-- Apply using npm run db:setup inside the migration transaction.


CREATE TABLE city (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    region text NOT NULL DEFAULT '' CHECK (char_length(region)<=100 AND region=btrim(region)),
    name text NOT NULL CHECK (name ~ '[^[:space:]]' AND char_length(name) <= 80),
    baseline_emissions numeric NOT NULL
        CHECK (baseline_emissions > 0 AND baseline_emissions <= 999999999
               AND baseline_emissions = round(baseline_emissions, 3)),
    target_year integer NOT NULL CHECK (target_year BETWEEN 1900 AND 2200)
);

CREATE TABLE climate_action (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    city_id integer NOT NULL REFERENCES city(id) ON DELETE RESTRICT,

    -- The five fields reviewed by the city team.
    title text NOT NULL CHECK (title ~ '[^[:space:]]' AND char_length(title) <= 120),
    sector text NOT NULL CHECK (sector IN ('transport', 'energy', 'buildings', 'waste', 'land use')),
    -- A point estimate or both ends of one annual estimate. No default midpoint.
    annual_reduction numeric
        CHECK (annual_reduction BETWEEN 0 AND 999999999
               AND annual_reduction = round(annual_reduction, 3)),
    reduction_low numeric,
    reduction_high numeric,
    CONSTRAINT one_estimate CHECK (
      (annual_reduction IS NOT NULL AND reduction_low IS NULL AND reduction_high IS NULL)
      OR (annual_reduction IS NULL AND reduction_low IS NOT NULL AND reduction_high IS NOT NULL
          AND reduction_low >= 0 AND reduction_low < reduction_high AND reduction_high <= 999999999
          AND reduction_low = round(reduction_low,3) AND reduction_high = round(reduction_high,3))
    ),
    status text NOT NULL CHECK (status IN ('planned', 'in progress', 'completed')),
    start_year integer NOT NULL CHECK (start_year BETWEEN 1900 AND 2200),

    -- A null icon uses the automatic suggestion. Validate choices against the UI catalog.
    icon_key text CHECK (icon_key ~ '^[a-z][a-z0-9-]{0,39}$'),

    -- Private. The application supplies the original text on import.
    source_text text CHECK (source_text ~ '[^[:space:]]' AND char_length(source_text) <= 12000),
    -- Generate once when opening a new draft. Retries reuse the same key.
    confirmation_id uuid NOT NULL,
    UNIQUE(city_id,confirmation_id)
);

-- Roles are provisioned once by the database owner. Keep login pools separate.
CREATE ROLE tracker_reader NOLOGIN;
CREATE ROLE tracker_staff NOLOGIN;
CREATE ROLE tracker_identity NOLOGIN;
CREATE SCHEMA tracker_private;
REVOKE ALL ON SCHEMA tracker_private FROM PUBLIC;
GRANT tracker_reader, tracker_staff, tracker_identity TO CURRENT_USER;
GRANT USAGE ON SCHEMA public TO tracker_reader, tracker_staff, tracker_identity;
GRANT USAGE ON SCHEMA tracker_private TO tracker_identity, tracker_staff;

CREATE UNIQUE INDEX city_distinct_place ON city (lower(btrim(name)), lower(btrim(region)));
CREATE INDEX action_year_by_city ON climate_action(city_id, start_year);
CREATE TABLE staff_account (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email text NOT NULL CHECK (email = lower(btrim(email)) AND char_length(email) <= 254
                               AND email ~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$') UNIQUE,
    role text NOT NULL DEFAULT 'city_admin' CHECK (role IN ('city_admin','super_admin')),
    city_id integer REFERENCES city(id) ON DELETE RESTRICT,
    active boolean NOT NULL DEFAULT true,
    password_hash text NOT NULL,
    CONSTRAINT account_scope CHECK (
        (role = 'city_admin' AND city_id IS NOT NULL) OR
        (role = 'super_admin' AND city_id IS NULL)
    )
);
CREATE INDEX account_by_city ON staff_account(city_id);
CREATE TABLE tracker_private.sign_in (
    token_hash bytea PRIMARY KEY,
    account_id uuid NOT NULL REFERENCES staff_account(id) ON DELETE CASCADE,
    expires_at timestamptz NOT NULL
);
CREATE INDEX session_by_account ON tracker_private.sign_in(account_id);

-- The trusted identity service calls this ONLY after verifying email ownership.
-- The public and staff roles cannot issue their own credentials.
CREATE FUNCTION tracker_private.issue_session(verified_email text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
    actor uuid;
    ticket uuid := gen_random_uuid();
BEGIN
    SELECT id INTO actor FROM public.staff_account
    WHERE email=lower(btrim(verified_email)) AND active FOR SHARE;
    IF actor IS NULL THEN RETURN NULL; END IF;
    INSERT INTO tracker_private.sign_in(token_hash,account_id,expires_at)
    VALUES (sha256(convert_to(ticket::text,'UTF8')),actor,statement_timestamp()+interval '8 hours');
    RETURN ticket;
END $$;
CREATE FUNCTION tracker_private.revoke_session(ticket uuid) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
    DELETE FROM tracker_private.sign_in WHERE token_hash=sha256(convert_to(ticket::text,'UTF8'))
$$;
CREATE FUNCTION tracker_private.invalidate_sessions() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
BEGIN
    DELETE FROM tracker_private.sign_in WHERE account_id=OLD.id;
    RETURN NEW;
END $$;
CREATE TRIGGER staff_access_changed AFTER UPDATE OF email,role,city_id,active,password_hash ON staff_account
FOR EACH ROW WHEN (OLD.* IS DISTINCT FROM NEW.*) EXECUTE FUNCTION tracker_private.invalidate_sessions();

-- Bind the opaque session ticket within each request transaction using
-- SELECT set_config('tracker.ticket', $1, true). Never use the requested city as identity.
CREATE FUNCTION tracker_private.actor() RETURNS TABLE(actor_id uuid, is_super boolean, home_city integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
    SELECT a.id, a.role='super_admin', a.city_id FROM public.staff_account AS a
      JOIN tracker_private.sign_in AS s ON a.id=s.account_id
     WHERE a.active AND s.expires_at > statement_timestamp()
       AND s.token_hash=sha256(convert_to(nullif(current_setting('tracker.ticket',true),''),'UTF8'))
$$;
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA tracker_private FROM PUBLIC;
GRANT EXECUTE ON FUNCTION tracker_private.issue_session(text), tracker_private.revoke_session(uuid) TO tracker_identity;
GRANT EXECUTE ON FUNCTION tracker_private.actor() TO tracker_staff;

ALTER TABLE city ENABLE ROW LEVEL SECURITY;
ALTER TABLE climate_action ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_account ENABLE ROW LEVEL SECURITY;

CREATE POLICY city_read ON city FOR SELECT TO tracker_staff
    USING ((SELECT is_super FROM tracker_private.actor()) OR id = (SELECT home_city FROM tracker_private.actor()));
CREATE POLICY city_edit ON city FOR UPDATE TO tracker_staff
    USING ((SELECT is_super FROM tracker_private.actor()) OR id = (SELECT home_city FROM tracker_private.actor()))
    WITH CHECK ((SELECT is_super FROM tracker_private.actor()) OR id = (SELECT home_city FROM tracker_private.actor()));
CREATE POLICY city_add ON city FOR INSERT TO tracker_staff
    WITH CHECK ((SELECT is_super FROM tracker_private.actor()));
CREATE POLICY actions_in_scope ON climate_action FOR ALL TO tracker_staff
    USING ((SELECT is_super FROM tracker_private.actor()) OR city_id = (SELECT home_city FROM tracker_private.actor()))
    WITH CHECK ((SELECT is_super FROM tracker_private.actor()) OR city_id = (SELECT home_city FROM tracker_private.actor()));

CREATE POLICY accounts_read ON staff_account FOR SELECT TO tracker_staff
    USING ((SELECT is_super FROM tracker_private.actor()) OR id = (SELECT actor_id FROM tracker_private.actor()));
CREATE POLICY accounts_add ON staff_account FOR INSERT TO tracker_staff
    WITH CHECK ((SELECT is_super FROM tracker_private.actor()) AND role='city_admin');
CREATE POLICY accounts_edit ON staff_account FOR UPDATE TO tracker_staff
    USING ((SELECT is_super FROM tracker_private.actor()) AND role='city_admin')
    WITH CHECK ((SELECT is_super FROM tracker_private.actor()) AND role='city_admin');

-- Protect the public name and region of existing cities from local renaming.
CREATE FUNCTION tracker_private.enforce_place() RETURNS trigger
LANGUAGE plpgsql SET search_path=pg_catalog,pg_temp AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM tracker_private.actor() WHERE is_super) THEN
       RAISE EXCEPTION 'Only a super admin may rename cities' USING ERRCODE='42501';
    END IF;
    RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION tracker_private.enforce_place() FROM PUBLIC;
CREATE TRIGGER protect_place BEFORE UPDATE OF name,region ON city
FOR EACH ROW WHEN (OLD.name IS DISTINCT FROM NEW.name OR OLD.region IS DISTINCT FROM NEW.region)
EXECUTE FUNCTION tracker_private.enforce_place();

GRANT SELECT, INSERT(name,region,baseline_emissions,target_year),
      UPDATE(name,region,baseline_emissions,target_year) ON city TO tracker_staff;
GRANT SELECT, INSERT(city_id,title,sector,annual_reduction,reduction_low,reduction_high,status,start_year,icon_key,source_text,confirmation_id), DELETE,
      UPDATE(title,sector,annual_reduction,reduction_low,reduction_high,status,start_year,icon_key)
      ON climate_action TO tracker_staff;
GRANT SELECT(id,email,city_id,role,active), INSERT(email,city_id,active,password_hash), UPDATE(email,city_id,active,password_hash) ON staff_account TO tracker_staff;
CREATE POLICY credentials ON staff_account FOR SELECT TO tracker_identity USING (active);
GRANT SELECT(email,active,password_hash) ON staff_account TO tracker_identity;

CREATE TABLE tracker_private.usage_window (
  bucket text PRIMARY KEY, started timestamptz NOT NULL DEFAULT now(), hits integer NOT NULL DEFAULT 1
);
GRANT SELECT,INSERT,UPDATE,DELETE ON tracker_private.usage_window TO tracker_identity;
CREATE INDEX usage_age ON tracker_private.usage_window(started);
GRANT DELETE,SELECT(expires_at) ON tracker_private.sign_in TO tracker_identity;


-- Deliberate public projection owned by the table owner. All saved actions are published.
CREATE VIEW published_city WITH (security_barrier=true) AS
    SELECT id, name, region, baseline_emissions, target_year FROM city;
CREATE VIEW published_action WITH (security_barrier=true) AS
    SELECT id, city_id, title, sector, annual_reduction, reduction_low, reduction_high, status, start_year, icon_key
    FROM climate_action;
REVOKE ALL ON city,climate_action,staff_account,published_city,published_action FROM PUBLIC;
GRANT SELECT ON published_city,published_action TO tracker_reader;
