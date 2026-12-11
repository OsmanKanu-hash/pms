# Implementation plan

Stack: React + Vite (client), plain Node.js `http` server (no Express), PostgreSQL on Supabase accessed with the `pg` driver and hand-written SQL (no Prisma). JavaScript throughout.

## Where things stand

| Phase | State |
|---|---|
| 0. Connect Supabase | Done |
| 1. Split the frontend | Done |
| 2. First server module (formulas) | Done |
| 3. Login and permissions | Done |
| 4. Records in the database | Done |
| 5. Calculations on the server | Not started |
| 6. Finish and deploy | Not started |

The remaining placeholder files all belong to phase 5 and start with `TODO (PLAN.md phase 5)`.

The original single-file app is kept in `archive/` for reference. Nothing imports it; delete the folder when you no longer need it.

## What phases 1 to 4 changed for users

| Change | Reason |
|---|---|
| Everyone signs in with an email and password | The role dropdown let anyone become administrator |
| The server checks every write against the role | Hiding buttons in the browser is not security |
| Mortality and eggs are recorded against a batch | Fixes orphaned records and per-type guessing |
| Batch age is calculated from the arrival date | Age advances without manual edits |
| Each egg record stores the layers alive on its date | Old production percentages stop changing |
| One egg entry per batch per day | Prevents duplicates |
| The vaccine checklist is per batch, with overdue and due-now markers | Each new batch starts its own schedule |
| Feed is calculated per batch and added up | Mixed flocks were calculated as one bird type |
| Formulas must total 100% | Typing mistakes were saved silently |
| A batch with records is archived, not deleted | Its history survives |
| Every delete asks for confirmation | One click used to delete |
| Net profit is shown on the dashboard and analysis page | Income and expenditure were never compared |

## Who can read what

Writes follow `shared/permissions.js` exactly. Reads are slightly wider for four lists, because pages every role can open are calculated from them:

| Data | Who can read it |
|---|---|
| Batches, egg records, mortality records, vaccination totals | Every signed-in user (summary tiles, dashboard, feeding and analysis need them) |
| Income and expenditure lists | Only roles with the Income or Expenditure page |
| Finance totals | Roles with Analysis, Income or Expenditure |
| Formulas, a batch's vaccine checklist, team members | Only roles with that page |

Phase 5 removes the need for the wider reads: once the server sends ready-made dashboard and analysis figures, the four lists can be restricted to their own pages.

## Phase 5: move the calculations to the server

1. `feeding.service.js`: move `dailyFeedGrams` and `buildFeedPlan` from `client/src/features/feeding/useFeedPlan.js`; expose `GET /api/feed-plan`.
2. `analysis.service.js` and `analysis.repository.js`: move `buildAnalysis` from `client/src/features/analysis/useAnalysis.js` and the dashboard figures from `useDashboard.js`; expose `GET /api/dashboard` and `GET /api/analysis`.
3. Unit tests in `server/tests/` for both services.
4. Client: the three hooks become single queries; restrict the four list endpoints above to their own pages.

Done when: `npm test` covers the calculations and the client contains none.

## Phase 6: finish and deploy

1. A one-time import screen if real records still sit in the old app's browser storage (keys start with `pms-`).
2. Date range filter on the finance pages.
3. Let people change their own password.
4. `npm run build`, then `npm start` with `NODE_ENV=production`: the Node server serves both the API and the built client from one port.
5. Host the Node server behind HTTPS and set `DATABASE_URL` there.

## Decisions still open

| Decision | Default taken | Why it matters |
|---|---|---|
| Broiler and Noiler vaccine schedules | Same eleven items as layers, as in the original app | Broilers are sold before the later doses; a vet should trim the list |
| Offline use | Not supported | The app needs the server and Supabase reachable; unreliable farm internet would need an offline queue |
| Password reset | An administrator sets a new password on the Role Access page | No email service is set up |
| Sign-in attempts | Not limited | Add a limit before the app is reachable from the internet |
