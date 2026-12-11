# Poultry Management System

Farm records for a poultry operation: bird batches, eggs, mortality, vaccines, feeding, feed formulas, income and expenditure, with role-based access.

- `client/` React + Vite single-page app
- `server/` Node.js API using the built-in `http` module and PostgreSQL (Supabase) through `pg`
- `shared/` code used by both, currently the role and permission table

See [PLAN.md](PLAN.md) for the build order and current state.

## Requirements

Node.js 22 or newer, and a Supabase project.

## Setup

```
npm install
```

Copy `server/.env.example` to `server/.env` and fill in `DATABASE_URL` (Supabase dashboard, Connect, Session pooler) and the `SEED_ADMIN_*` values. Then:

```
npm run migrate
npm run seed
```

Start the app with `npm run dev`, open http://localhost:5173 and sign in with the `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` you set. Add the rest of the team on the Role Access page.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts the client on port 5173 and the API on port 4000 |
| `npm run dev:client` | Client only |
| `npm run dev:server` | API only |
| `npm run migrate` | Applies new SQL files from `server/db/migrations` |
| `npm run seed` | Creates the first administrator, vaccine schedule and default formulas |
| `npm test` | Runs the server tests |
| `npm run build` | Builds the client into `client/dist` |
| `npm start` | Runs the API, which also serves `client/dist` |

## How a request flows through the server

`server.js` receives it, `app.js` finds the route, then the route's handlers run in order: `requireAuth`, `requirePermission`, `validate`, and finally the controller. The controller calls a service (business rules), which calls a repository (SQL).

## How a page gets its data

Each folder in `client/src/features/` holds one page, its form, and a `use...` hook. The hook fetches from the API through `api/client.js` and TanStack Query; the page never calls `fetch` itself. `useCrudForm` holds the form state and `useResourceMutations` does the save and delete, so every add/edit screen follows the same pattern.
