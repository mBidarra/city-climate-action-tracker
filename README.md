# Climate Tracker

Residents can look up their city, check which climate actions have started and see how much of the annual emissions baseline the plan could cover. City teams can turn a paragraph into an editable draft and compare the effect of a change before publishing.

## Try the product

- **Residents** can search for a city or region, choose **View climate report**, filter by status or sector, and open an action to see how the estimates work. The welcome page links to short explanations of climate actions and greenhouse gases.
- **City admins** sign in at `/login`. They can set targets, import text, add or edit actions, and compare annual scenarios for their city. Select **Solar panels** under **Try a sample**, then **Review action**. The impact card compares the current plan with the proposed change. For Riverside, 1,200 additional tonnes per year would move coverage from 10% to 10.5% if there is no overlap. Cancel to discard the draft. The separate **Emissions projection** tab shows the yearly scenario.
- **Super admins** can switch cities, register new ones and manage ordinary staff accounts. Account changes revoke existing sessions. A super admin provisions each city admin with a unique password and shares it privately. There is no public registration.

With the optional fictional data, Greenville in North Valley has six actions, Riverside has two, and Greenville in South Valley has none. Without seed data the first super admin creates a city before entering actions.

## Run locally

Use Node.js 22.14 or later, npm and a dedicated PostgreSQL database. Docker Compose runs only the database. A local PostgreSQL installation also works. Provide a database owner that can create roles during setup.

1. Copy `.env.example` to `.env`. Set a unique URL-safe `POSTGRES_PASSWORD` and use the same value in `DATABASE_URL`. For another database, set the corresponding URL.
2. Set `ADMIN_EMAIL` and a unique `ADMIN_PASSWORD` of 14–128 characters for the initial super admin. To populate an empty database with examples, set `SEED_DEMO=true`. An optional `CITY_ADMIN_PASSWORD` creates the scoped example account for `team@climate.example`. Use distinct passwords.
3. Run the following commands, skipping `db:start` when using an existing database.

```sh
npm ci
npm run db:start
npm run db:setup
npm run dev
```

Open [the local app](http://localhost:3000). The setup script records applied migrations and preserves existing accounts. Bootstrap credentials are only used by the setup script. Keep them outside the deployed application. The Compose volume retains records when the container is stopped.

## How the application works

| Layer | Code | Responsibility |
| --- | --- | --- |
| Next.js App Router | `app/` | Server Components read reports and validate staff access. Server Actions check credentials, validate edits and refresh cached public data. |
| Browser UI | `ui/` | React forms, city selector, public filters, SVG scenarios, keyboard-accessible year selection and data tables. |
| Domain | `src/coverage.ts`, `src/projection.ts` | Annual reductions, sector totals, status counts, estimate ranges and yearly scenarios. |
| Input and extraction | `src/contracts.ts`, `src/extraction.ts`, `src/local.js` | Zod contracts, provider requests, evidence checks and fallback parsing. |
| Persistence | `src/repository.ts`, `db/001.sql` | Drizzle parameterized SQL, PostgreSQL views, transaction-scoped roles and row-level security. |

A staff session lasts eight hours. PostgreSQL stores the ticket digest and the browser keeps an HTTP-only cookie. Passwords use salted scrypt. Requests bind the actor inside a transaction. Public views omit source text and staff details. A separate identity role issues tickets after password verification. Staff queries use the current actor and city permissions. Only published records reach the public read model.

### How to read the numbers

The plan includes each action whose listed start year falls on or before the target year. The status strip counts all published actions by stage. No percentage of implementation is inferred. Coverage is capped at 100% and the underlying potential remains visible. A green result means the estimated plan could cover the baseline. A gap stays visible in red, and a range straddling the target is uncertain. Judging schedule performance needs dated emissions measurements.

The staff chart compares the full plan with in-progress and completed actions only. Each eligible action contributes its full annual estimate from the listed start year. The cut persists each year without compounding. Reductions are additive and assume a constant baseline that excludes their effects. Project overlap or effects already in the inventory can overstate reductions. The dotted reference connects the baseline at the first scenario year to zero at the target year.

For a reduction range, subtract the high estimate to find the lowest remaining emissions and the low estimate to find the highest. Both bounds stop at zero. In Greenville the six actions imply 372,000 tonnes of CO₂ per year remaining. A new annual reduction of 18,000–26,000 from 2029 gives 346,000–354,000 from then onward. A city team can flag a past planned date for review.

### Text import

Set `OPENROUTER_API_KEY` on the server to use [GLM 5.3 Flash](https://openrouter.ai/z-ai/glm-5.3-flash). The optional `OPENROUTER_MODEL` defaults to `z-ai/glm-5.3-flash`. Only submit text suitable for an external provider. Without a key, or when a provider request fails, the UI labels the limited local parser. It supports common patterns and leaves uncertain fields for review. A model may misinterpret the source even when its JSON is valid.

The server checks the schema and numeric evidence. The admin reviews the source alongside the draft. An inferred deadline needs confirmation or correction. The signed review binds the original text to the session, city and draft ID. Only an explicit publication writes the action. The original source stays private and subsequent edits preserve it.

## Checks

```sh
npm run typecheck
npm test
npm run eval
npm run test:db
npm run build
npm start -- --hostname 127.0.0.1 --port 3498
```

Run `npm run test:e2e` in another terminal against a disposable seeded local database. Use `CHROME_PATH` to select a Chrome executable. The flow publishes, edits and removes a temporary action and reassigns the example account before restoring it. Database access tests roll back their transaction.

### Public accessibility checks

Run `npm run test:a11y` against the seeded app after the editing tests finish. It uses Chrome, Playwright and axe-core to check public pages, empty states, keyboard navigation, city search, dialogs, filters, high contrast and reflow at 640 and 320 CSS pixels. The end-to-end suite also checks the admin impact card with individual estimates and ranges.

For a manual pass, use NVDA with Chrome or VoiceOver with Safari. Start with the skip link, search for a nonexistent city, then choose Greenville in North Valley. Confirm that the selected region is announced and Tab reaches **View climate report**. Check the page title, sector amounts and action stages. Open the calculation dialog, press Escape and confirm that focus returns to the triggering button. Check result counts when filtering and clearing filters. Repeat at 200% and 400% zoom, with high contrast enabled, and check text against illustrations. Automated scans alone cannot establish accessibility conformance.

### Extraction checks

The Python evaluator uses eight synthetic paragraphs. It defaults to local rules. To evaluate a real model, supply the server key in the process environment and run `python evals/check.py --live`. This makes eight provider requests and counts fallback responses as failures.

## Deploy

Import the repository root as a single Next.js project in Vercel. Use a pooled `DATABASE_URL` for request traffic. Run `npm run db:setup` once from a trusted shell with `DATABASE_URL_UNPOOLED` set to the direct connection and the initial admin environment variables set. Supply separate databases for previews. Configure the production OpenRouter key when ready and redeploy to activate it.

The UI and Server Actions share the same deployment. There is no database container in the hosted application. Vercel and Neon can both run in São Paulo. For production use beyond a demonstration, add a managed account recovery flow, an audit log, backups with restore testing and conflict detection for concurrent edits.
