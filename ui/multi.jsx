"use client";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Users,
  ArrowLeft,
  Pencil,
  UserRoundPlus,
  LogOut,
} from "lucide-react";
import { Workspace } from "./admin-entry.jsx";
import { CityForm, blankCity } from "./setup.jsx";
import { Logo } from "./art.jsx";
import { Dialog } from "./common.jsx";
import { Picker, place } from "./picker.jsx";
import { signOut } from "../app/auth";
import { manageStaff, saveCity } from "../app/actions";
function Accounts({ accounts, cities, save, exit }) {
  const [draft, edit] = useState(null),
    [error, warn] = useState("");
  const open = (d) => {
    edit(d);
    warn("");
  };
  const commit = async (e) => {
    e.preventDefault();
    let email = draft.email.trim().toLowerCase();
    if (!draft.city) return warn("Choose one city for this account.");
    if (accounts.some((a) => a.email === email && a.id !== draft.id))
      return warn("That email already has an account.");
    const result = await save({
      ...draft,
      email,
      password: draft.password || undefined,
    });
    if (!result.ok) return warn(result.error);
    edit(null);
  };
  return (
    <div className="app accounts">
      <header>
        <div className="container headerInner">
          <a className="brand" href="/admin">
            <Logo />
            <span>Climate Tracker</span>
          </a>
          <button className="exitAccount" onClick={exit}>
            <LogOut size={17} />
            Sign out
          </button>
        </div>
      </header>
      <main className="container directory">
        <a className="backTeam link" href="/admin">
          <ArrowLeft size={16} />
          Back to city team
        </a>
        <div className="between pageHeading">
          <div>
            <h1>Admin accounts</h1>
            <p>
              Each city admin manages one city. Changes to access take effect
              immediately.
            </p>
          </div>
          <button
            className="btn primary addAdmin"
            onClick={() => open({ email: "", city: null, active: true })}
          >
            <UserRoundPlus />
            Add admin
          </button>
        </div>
        <div className="accountPanel">
          <div className="accountLine head">
            <span>Account</span>
            <span>City access</span>
            <span>Status</span>
            <span />
          </div>
          {accounts.map((a) => (
            <div className="accountLine" key={a.id}>
              <div>
                <b>{a.email}</b>
                <small>{a.super ? "Super admin" : "City admin"}</small>
              </div>
              <span>
                {a.super
                  ? "All cities"
                  : place(cities.find((c) => c.id === a.city))}
              </span>
              <span className={"live " + (!a.active ? "off" : "")}>
                {a.active ? "Active" : "Disabled"}
              </span>
              {!a.super && (
                <button
                  aria-label={"Edit " + a.email}
                  className="link editAdmin"
                  onClick={() => open(a)}
                >
                  <Pencil size={15} />
                  Edit
                </button>
              )}
            </div>
          ))}
        </div>
        {draft && (
          <Dialog
            title={draft.id ? "Edit city admin" : "Add city admin"}
            close={() => edit(null)}
          >
            <form onSubmit={commit}>
              <div className="formFields">
                <label>
                  Work email
                  <input
                    name="accountEmail"
                    required
                    type="email"
                    maxLength={254}
                    pattern=".+@.+[.].+"
                    placeholder="name@city.example"
                    value={draft.email}
                    onChange={(e) => edit({ ...draft, email: e.target.value })}
                  />
                </label>
                <Picker
                  cities={cities}
                  value={draft.city}
                  label="Assigned city"
                  change={(city) => {
                    edit({ ...draft, city });
                    warn("");
                  }}
                />
                <label>
                  {draft.id
                    ? "New password (leave blank to keep)"
                    : "Initial password"}
                  <input
                    type="password"
                    minLength={14}
                    maxLength={128}
                    required={!draft.id}
                    name="newPassword"
                    autoComplete="new-password"
                    placeholder="At least 14 characters"
                    value={draft.password || ""}
                    onChange={(e) =>
                      edit({ ...draft, password: e.target.value })
                    }
                  />
                </label>
                <label className="activation">
                  <input
                    type="checkbox"
                    checked={draft.active}
                    onChange={(e) =>
                      edit({ ...draft, active: e.target.checked })
                    }
                  />
                  Allow sign-in
                </label>
                <p className="smallInfo">
                  Share the password privately. Access changes and password
                  resets end existing sessions.
                </p>
                {error && (
                  <p role="alert" className="error">
                    {error}
                  </p>
                )}
              </div>
              <div className="modalfoot">
                <button
                  className="btn"
                  type="button"
                  onClick={() => edit(null)}
                >
                  Cancel
                </button>
                <button className="btn primary">Save account</button>
              </div>
            </form>
          </Dialog>
        )}
      </main>
    </div>
  );
}
function NewCity({ onAdd, close, cities }) {
  const [error, warn] = useState("");
  const [values, set] = useState({ ...blankCity, region: "" });
  return (
    <Dialog title="Add city" close={close}>
      {error && (
        <p className="formError" role="alert">
          {error}
        </p>
      )}
      <CityForm
        values={values}
        setValues={set}
        close={close}
        creating
        save={async (c) => {
          const r = await onAdd(c);
          if (!r.ok) warn(r.error);
        }}
        cities={cities}
        superAdmin
      />
    </Dialog>
  );
}

export function Team({ state, directory = false, projection = false }) {
  const { cities, accounts, city, records, superAdmin } = state;
  const [adding, newCity] = useState(false);
  const [tab, setTab] = useState(projection ? "projection" : "actions");
  const router = useRouter();
  const select = (id) =>
    router.push(
      "/admin?city=" + id + (tab === "projection" ? "&view=projection" : ""),
    );
  if (directory && superAdmin)
    return (
      <Accounts
        accounts={accounts}
        cities={cities}
        save={manageStaff}
        exit={() => signOut()}
      />
    );
  const controls = superAdmin ? (
    <div className="superTools">
      {city && (
        <Picker
          label="Managing city"
          value={city.id}
          cities={cities}
          change={select}
        />
      )}
      <button className="btn addCity" onClick={() => newCity(true)}>
        <Plus />
        Add city
      </button>
      {city && (
        <a className="btn accountsLink" href="/admin?view=accounts">
          <Users />
          Admin accounts
        </a>
      )}
    </div>
  ) : null;
  const add = async (c) => {
    const r = await saveCity(null, c);
    if (r.ok) {
      newCity(false);
      setTab("actions");
      router.push("/admin?city=" + r.value);
    }
    return r;
  };
  return (
    <>
      {city ? (
        <Workspace
          key={city.id}
          tab={tab}
          setTab={setTab}
          city={city}
          cities={cities}
          switcher={controls}
          actions={records}
          signOut={() => signOut()}
        />
      ) : (
        <div className="app team variantC">
          <main className="container directory">
            <h1>Set up your first city</h1>
            <p>Set a baseline and target year before publishing actions.</p>
            {controls}
            <button className="link" onClick={() => signOut()}>
              Sign out
            </button>
          </main>
        </div>
      )}
      {adding && superAdmin && (
        <NewCity onAdd={add} close={() => newCity(false)} cities={cities} />
      )}
    </>
  );
}
