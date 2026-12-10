# Come Say Hi

Neighbors visiting neighbors. An older neighbor phones a line and asks for some company, a walk or a
hand with groceries. A coordinator calls back and offers the visit to volunteers screened by local
nonprofits. The first volunteer to say yes makes the visit and earns goodwill when it is finished.

This is a working demo on made-up data. Seniors never use it: they only use the phone.

## What it does

**Coordinator**

- Logs a request from a phone message, then confirms it on a callback and adds the address.
- Offers the visit to screened, active volunteers, nearest first.
- Sees every request grouped by what it needs next, with a flag on anything waiting over a day.
- Rings the senior after the visit and records whether they would like the volunteer again.
- Sees and resolves concerns raised by volunteers.

**Volunteer**

- Sees open offers with a first name and neighborhood only.
- Says yes or no. The first yes gets the visit; the surname, phone number and address appear then.
- Checks in on arrival and out when leaving, or hands the visit back.
- Earns one goodwill per finished visit and keeps a history of visits.

## Rules the code enforces

- A volunteer sees a senior's surname, phone number and address only while they hold that visit.
  The details are hidden again once it is finished.
- Only volunteers whose organization has confirmed their screening can be offered a visit.
- A home visit cannot be confirmed without an address taken on the callback.
- Only one volunteer can win an offer, even if two accept at the same moment.
- Goodwill is awarded once, at check-out. Accepting earns nothing.

These live in `lib/requests.ts` and `lib/visits.ts` and are covered by `tests/flow.test.ts`.

## Not built yet

- **Real sign-in.** Demo mode lets anyone sign in as any seeded person. Do not put real people's
  details into a site running in demo mode.
- **The phone line.** Requests are typed in by the coordinator. A voicemail number that creates
  requests automatically is the next piece.
- **Notifications.** Volunteers see offers when they open the page; nothing is texted or emailed.

## Run it

Needs Node 22 and a Postgres database.

```bash
cp .env.example .env.local
docker compose up -d db      # or point DATABASE_URL at any Postgres
npm install
npm run db:reset             # creates the tables and loads the demo data
npm run dev
```

Then open http://localhost:3000.

| Command | What it does |
|---|---|
| `npm run dev` | Start the app locally |
| `npm test` | Run the rule tests against `TEST_DATABASE_URL` (its tables are wiped each run) |
| `npm run db:migrate` | Apply new migrations in `db/migrations` |
| `npm run db:reset` | Drop everything and reload the demo data |
| `npm run lint` / `npm run typecheck` | Static checks |

## Layout

| Path | Contents |
|---|---|
| `app/` | Pages (Next.js App Router) and `actions.ts`, the form handlers |
| `lib/requests.ts` | Coordinator rules: log, confirm, offer, cancel, follow up |
| `lib/visits.ts` | Volunteer rules: offers, accept, check in and out, goodwill |
| `lib/auth.ts`, `lib/session.ts` | Signed session cookie and role checks |
| `db/migrations/` | SQL schema |
| `scripts/` | Migration and demo-data scripts |
| `reports/`, `research_notes/` | The research behind the plan |
