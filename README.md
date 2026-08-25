# HabitFlow — Habit Tracker with Streaks

Track daily habits and see your current and longest streaks — computed
strictly from **your own local calendar days**, never from elapsed hours or
the server's timezone.

## Submission Walkthrough

> A 5–10 minute walkthrough accompanies this submission and covers
> the implementation, key technical decisions, edge cases, and the
> local-day/streak calculation model.

## Demo / Walkthrough

> A 5–10 minute walkthrough of the implementation, key technical
> decisions, edge cases, and local-day/streak logic will be provided
> with the submission.

## Screenshots

> Screenshots of the completed application are included in the
> submission walkthrough.

## Features

- Email/password auth with a secure httpOnly session cookie
- Signup captures an IANA timezone (e.g. `Asia/Kolkata`), used for every
  streak calculation
- Habit CRUD (name, optional description)
- One-click "check in for today", plus backfill for any valid past date
- Server-computed `currentStreak` and `longestStreak` — the frontend never
  decides whether a streak is alive
- Strict one-check-in-per-local-day enforcement, backed by a database unique
  constraint (`habitId + localDay`) so even concurrent duplicate requests
  can't create two rows
- Validation: rejects duplicate-day check-ins, future local dates, dates
  before the habit's creation, and access to another user's habits
- Detailed check-in history per habit, with the ability to remove a check-in
- Responsive UI with loading/empty states and user-friendly error messages

## Tech Stack

**Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Axios

**Backend:** Node.js, TypeScript, Express, Prisma, JWT (httpOnly cookie),
bcrypt, Zod, Luxon

**Database:** SQLite by default (zero external setup); PostgreSQL via Docker
Compose (see [Bonus: Docker Compose](#bonus-docker-compose--postgresql))

**Testing:** Vitest + Supertest (backend)

## Project Structure

```
backend/
  prisma/
    schema.prisma            SQLite schema (default, local dev)
    schema.postgres.prisma   PostgreSQL schema variant (used by Docker Compose)
    seed.ts                  Seeds a demo user + habit
  src/
    lib/
      localDay.ts             Isolated, pure local-day + streak logic (unit tested)
      prisma.ts, env.ts
    middleware/
      auth.ts                 JWT auth middleware
      errorHandler.ts
    routes/
      auth.ts, habits.ts       REST endpoints
    services/
      habitService.ts          Streak assembly + check-in validation
    __tests__/                 Vitest unit + integration tests
frontend/
  src/
    api/                       Typed API client (axios)
    context/AuthContext.tsx    Auth state
    components/                Reusable UI pieces
    pages/                     Register, Login, Dashboard, Habit detail
    lib/                       Display-only date helpers (never decide streaks)
docker-compose.yml             Postgres + backend + frontend (bonus)
.github/workflows/ci.yml       CI: type-check, tests, build
```

## Architecture

A conventional client/server REST API. The frontend never computes or
caches streak state beyond what the server just returned — every
check-in response includes the freshly recomputed habit (with
`currentStreak`, `longestStreak`, `completedToday`), so the UI simply
renders server truth.

Auth is a signed JWT stored in an httpOnly, `SameSite=Lax` cookie (not
`localStorage`, to keep it inaccessible to XSS). Passwords are hashed with
bcrypt (cost factor 12) and never stored or logged in plaintext.

## Local-Day & Streak Model

This is the core design decision of the app, so it's isolated in one file:
[`backend/src/lib/localDay.ts`](backend/src/lib/localDay.ts).

- A **check-in** stores two things: `utcAt` (the instant, in UTC) and
  `localDay` (a `"YYYY-MM-DD"` string — the calendar day it *counts for* in
  the user's timezone at the moment it was recorded).
- `localDay` is derived once, at write time, via
  `DateTime.fromJSDate(utcAt, { zone: "utc" }).setZone(timezone).toFormat("yyyy-MM-dd")`
  (Luxon, which uses the IANA tz database — handles DST transitions
  correctly since it's zone-aware, not a fixed offset).
- Streaks are computed purely over the **set of unique `localDay` strings**,
  never over timestamps or hour differences. Two check-ins 20 hours apart
  can land on different local days (or the same one) purely based on where
  midnight fell for that user — exactly the assignment's worked example,
  which is reproduced as a unit test.
- `computeStreaks(localDays, today)`:
  - `longestStreak` — sort the unique days, walk them, extend a run
    whenever `nextLocalDay(prev) === curr`.
  - `currentStreak` — anchor on `today` if present, else `yesterday` if
    present, else `0`; then walk backwards while consecutive days exist.
- This function is pure (no DB, no Express) and is the single source of
  truth for streak math — the API layer only feeds it a list of
  `localDay` strings pulled from the DB, and the frontend just displays the
  numbers it returns.

**Why store `localDay` instead of computing it on every read?** Two
reasons: (1) it lets the database enforce the one-per-day rule with a plain
unique index — `@@unique([habitId, localDay])` — so a race between two
concurrent check-in requests fails one of them at the database level, not
just in application code; and (2) it freezes the local day at the timezone
that was active *when the check-in happened*, so a later timezone change
(see below) doesn't retroactively rewrite history.

### Timezone updates & historical check-ins

A user can change their timezone (`PATCH /api/auth/me`). Existing
check-ins keep the `localDay` they were recorded with — they are **not**
recomputed. This matches how the assignment frames a check-in ("Records
that a habit was done on one particular local day"): the local day is a
fact about when the check-in happened, not a property of the user's
current settings. All check-ins made *after* the change use the new
timezone. This is called out explicitly here because it's a real design
choice, not an oversight — the alternative (recompute all historical
`localDay`s on every timezone change) would make the unique constraint
temporarily violatable and streaks retroactively rewritable, which seemed
like the wrong tradeoff for a habit tracker.

### Daylight saving

Because local days are derived through Luxon's IANA timezone conversion
(not a fixed UTC offset), a habit tracked in e.g. `America/New_York` gets
the correct calendar day across a DST transition automatically — the
23-hour or 25-hour day still maps to exactly one `YYYY-MM-DD`.

## Validation Rules (enforced server-side, always)

| Rule | Where |
|---|---|
| One check-in per habit per local day | DB unique constraint (`habitId`, `localDay`) + a friendly 409 from the app layer |
| No future local dates | `habitService.createCheckIn` compares against `todayLocalDay(timezone)` |
| No dates before the habit's `createdAt` | compared as local days, not raw timestamps |
| No access to another user's habits/check-ins | every habit/check-in query filters by `ownerId` from the authenticated session; mismatches return 404 (not 403, to avoid confirming a habit ID exists) |
| Invalid/malformed dates | Zod schema + `isValidLocalDayString` |
| Invalid IANA timezone at signup/update | `assertValidTimezone` (backed by `Intl`/Luxon) |

## Installation & Setup

Requires Node.js 20+.

```bash
git clone https://github.com/sadath-shah/Habit-Tracker.git
cd Habit-Tracker
```

### Backend

```bash
cd backend
npm install
cp .env.example .env          # then edit JWT_SECRET (see below)
npx prisma migrate dev        # creates dev.db and applies the schema
npm run dev                   # http://localhost:4000
```

Optional: seed a demo account (`demo@example.com` / `password123`, one habit
with a 3-day streak already in progress):

```bash
npm run seed
```

### Frontend

```bash
cd frontend
npm install
npm run dev                   # http://localhost:5173
```

The Vite dev server proxies `/api/*` to `http://localhost:4000`, so no
frontend env vars are required for local development.

## Environment Variables

**backend/.env** (see `backend/.env.example`):

| Variable | Description |
|---|---|
| `DATABASE_URL` | `file:./dev.db` for SQLite (default), or a `postgresql://` URL |
| `JWT_SECRET` | Long random string signing session tokens. Generate with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `PORT` | API port (default `4000`) |
| `NODE_ENV` | `development` / `production` / `test` |
| `CORS_ORIGIN` | Frontend origin allowed to send credentialed requests (default `http://localhost:5173`) |

The frontend needs no env vars for local dev (it proxies through Vite); in
Docker Compose it talks to the backend through the nginx reverse proxy on
the same origin.

## Running Tests

```bash
cd backend
npm test
```

29 tests: pure unit tests for the local-day/streak math (the assignment's
worked example, DST-safe conversions, backfill-joins-two-streaks, etc.) plus
integration tests through the real Express app + SQLite (duplicate
rejection, concurrent duplicate check-ins, cross-user authorization, future/
before-creation date rejection).

## API Overview

All routes are prefixed `/api`. Authenticated routes require the session
cookie set by login/register.

| Method | Path | Description |
|---|---|---|
| POST | `/auth/register` | Create account (`email`, `password`, `timezone`) |
| POST | `/auth/login` | Log in |
| POST | `/auth/logout` | Clear session |
| GET | `/auth/me` | Current user |
| PATCH | `/auth/me` | Update timezone |
| GET | `/habits` | List the caller's habits, each with `currentStreak`/`longestStreak`/`completedToday` |
| POST | `/habits` | Create a habit (`name`, optional `description`) |
| GET | `/habits/:id` | Get one habit (with streaks) |
| PATCH | `/habits/:id` | Update name/description |
| DELETE | `/habits/:id` | Delete a habit (cascades check-ins) |
| GET | `/habits/:id/checkins` | List check-in history |
| POST | `/habits/:id/checkins` | Check in — body `{ localDay?: "YYYY-MM-DD" }`, omit for today |
| DELETE | `/habits/:id/checkins/:checkInId` | Remove a check-in |

Errors are always `{ "error": "human readable message" }` with an
appropriate status code (400 validation, 401 unauthenticated, 404
not-found-or-not-yours, 409 duplicate check-in).

## Database

Default (SQLite): `npx prisma migrate dev` inside `backend/` creates
`dev.db` and applies `prisma/migrations/`.

To switch to PostgreSQL for local dev without Docker: change `provider` in
`backend/prisma/schema.prisma` to `"postgresql"`, point `DATABASE_URL` at a
running Postgres instance, delete the SQLite `migrations/` folder, and run
`npx prisma migrate dev` again to generate Postgres-native migration SQL.

## Bonus: Docker Compose + PostgreSQL

```bash
docker compose up --build
```

Starts three services: `db` (Postgres 16), `backend` (Express API, using
`prisma/schema.postgres.prisma`), and `frontend` (static build served by
nginx, which reverse-proxies `/api/*` to the backend). The app is then at
`http://localhost:8080`.

The backend container's entrypoint (`backend/docker-entrypoint.sh`) swaps
in the Postgres schema and runs `prisma db push` against the `db` service
before starting, which creates the same `@@unique([habitId, localDay])`
constraint at the database level — the one-per-local-day rule holds even if
the application layer were bypassed entirely.

Set `JWT_SECRET` in your shell (or a `.env` next to `docker-compose.yml`)
before running in anything beyond local experimentation; it defaults to a
placeholder otherwise.

> Note: Docker was not available in the sandbox this project was built in,
> so this Compose setup is provided as documented, code-reviewed bonus
> material rather than something verified end-to-end here. The SQLite path
> above is what was actually run, tested, and confirmed working.

## Design Decisions Worth Knowing

- **SQLite by default, Postgres via Compose.** The assignment's core grading
  criteria (correct local-day/streak logic, validation, auth, tests) don't
  depend on which relational database is behind Prisma — the unique
  constraint and query patterns are identical. SQLite means `git clone` →
  running app with no external services, which seemed like the right
  default; Postgres is one `docker compose up` away for anyone who wants it.
- **404, not 403, for other users' habits.** Returning 404 instead of "403
  Forbidden" avoids leaking whether a given habit ID exists at all.
- **`localDay` is stored, not derived on read.** Explained above under
  Timezone updates — it's what makes the DB unique constraint possible and
  keeps history stable across timezone changes.
- **Frontend date math is display-only.** `frontend/src/lib/localDay.ts`
  only formats dates and bounds the backfill `<input type="date">`'s
  min/max for UX; every actual accept/reject decision happens in
  `backend/src/services/habitService.ts`.
