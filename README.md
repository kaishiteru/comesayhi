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
- **The phone line.** Phone messages are typed in by the coordinator. A voicemail number that
  creates requests automatically is the next piece.
- **A number for the text line.** The app can receive texts (see below), but no number is
  connected yet.
- **Notifications.** Volunteers see offers when they open the page; nothing is texted or emailed.

## The text line

A senior can text instead of phoning. The text opens a request under "Call back" with their words
attached, and they get one automatic reply saying a coordinator will ring them. Nothing reaches a
volunteer until the coordinator has spoken to them and filled in a name, as with a phone message.
More texts from the same number before that callback are added to the same request.

To connect a real number, buy one from Twilio, set its "a message comes in" webhook to
`https://<your site>/api/texts/inbound` (HTTP POST), and set `TWILIO_AUTH_TOKEN` and
`TEXT_WEBHOOK_URL` (see `.env.example`). Requests without Twilio's signature are refused, and
with the two variables unset the route answers "not set up". Twilio handles STOP and HELP replies
itself. US carriers require the number to be registered before it can text people.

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
| `npm run preview:build` | Rebuild `preview/index.html`, the browser-only click-through |

## Layout

| Path | Contents |
|---|---|
| `app/` | Pages (Next.js App Router) that load data, and `actions.ts`, the form handlers |
| `ui/` | The screens, built from [HeroUI](https://heroui.com) components. `ui/kit.tsx` holds the shared pieces; `app/globals.css` holds the theme |
| `preview/` | The same screens running on made-up data in the browser, with no database. `src/` is the source; `index.html` is the built file |
| `lib/requests.ts` | Coordinator rules: log, confirm, offer, cancel, follow up |
| `lib/visits.ts` | Volunteer rules: offers, accept, check in and out, goodwill |
| `lib/texts.ts`, `app/api/texts/inbound/` | The text line: storing incoming texts and the webhook that receives them |
| `lib/auth.ts`, `lib/session.ts` | Signed session cookie and role checks |
| `db/migrations/` | SQL schema |
| `scripts/` | Migration and demo-data scripts |
| `reports/`, `research_notes/` | The research behind the plan |

## Design

The interface uses HeroUI v3 components (built on React Aria) with Tailwind CSS v4 for layout.
The theme in `app/globals.css` changes HeroUI's accent to green and darkens its muted, status and
field-border colors so text and controls meet WCAG AA contrast. Kinds of request and statuses are
written as plain text; chips are kept for the two things that need attention (a long wait, a
concern, screening not confirmed).
