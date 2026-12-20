# ApplyTrack

ApplyTrack is a MERN job-application and interview tracker. The React client and Express API are separate npm workspaces; application data is persisted in MongoDB.

## Features

- Dashboard totals for applications, shortlisted applications, interviews, offers, and rejections, with MongoDB-backed status and six-month activity charts.
- Application create, view, update, and delete, with status changes, company/role search, status filters, sorting, and pagination.
- Interview scheduling, editing, removal, preparation notes, and follow-up outcomes on each application.
- Responsive sidebar, dashboard cards, application table, accessible forms, and loading, empty, error, and success states.
- No seeded job records or browser storage; dashboard and application data are served by the API from MongoDB.

## Requirements

- Node.js 20 or newer and npm
- MongoDB running locally, or a MongoDB connection string

## Setup

1. Install Node.js 20+ (which includes npm) and run `npm install` from the repository root. This creates the root `package-lock.json`; commit it for reproducible installs.
2. Start a local MongoDB service or create a MongoDB database/connection string.
3. In PowerShell, copy the server template with `Copy-Item server\.env.example server\.env`; set `MONGODB_URI` to the reachable database URI.
4. Optionally copy the client template with `Copy-Item client\.env.example client\.env.local`. Its default API URL already matches the local server.
5. Run both workspaces from the repository root with `npm run dev`, then open `http://127.0.0.1:5173`.

The API listens on `127.0.0.1:5000` by default and the Vite client on `127.0.0.1:5173` (Vite fails rather than silently switching ports). The API binds to loopback because authentication is out of scope for this local assessment; do not expose it on a public or shared network. The root `.env.example` is a reference template; the server and Vite read their respective workspace environment files.

## Environment variables

| Variable | Read by | Default / purpose |
|---|---|---|
| `MONGODB_URI` | Server | Required MongoDB connection string; local template uses `mongodb://127.0.0.1:27017/applytrack`. |
| `PORT` | Server | API listen port; defaults to `5000`. |
| `CLIENT_ORIGIN` | Server | Allowed browser origin; defaults to `http://127.0.0.1:5173` and must match the client origin. |
| `VITE_API_URL` | Client | API base URL; defaults to `http://127.0.0.1:5000/api`. |

Keep actual `.env` files and credentials out of version control. The server requires MongoDB and fails clearly if its URI is missing or the database cannot be reached; it does not switch to sample data.

## Workspace scripts

- `npm run dev` starts the client and API together.
- `npm run build` runs each workspace's build script, when defined.
- `npm test` runs each workspace's test script, when defined.
- `npm test --workspace=@applytrack/client` runs the API-client tests.
- `npm test --workspace=@applytrack/server` runs API validation, route-contract, and analytics tests.

## Architecture

- `client/` contains the Vite-powered React application and its browser-facing API configuration.
- The client uses Tailwind CSS for styling, React Hook Form/Zod for validated forms, and Recharts for database-backed analytics.
- `client/src/pages/` contains the overview dashboard and paginated applications workspace; `client/src/components/` holds reusable forms, status badges, dialogs, and interview management.
- `client/src/api/client.js` centralizes requests to `VITE_API_URL`; the dashboard reads MongoDB-derived metrics from the analytics endpoint.
- `server/src/app.js` composes the Express middleware and API routes; `server/src/server.js` connects to MongoDB before listening.
- `server/src/models/` defines persisted Mongoose application records and embedded interviews.
- `server/src/controllers/` and `server/src/routes/` implement the applications and interview REST endpoints.
- `server/src/validators/` validates request bodies and query filters; `server/src/middleware/` formats route, validation, and server errors.

Real application and interview data belongs in MongoDB. Configure a reachable database before running the API; do not use browser storage or sample records as a substitute for database persistence. Keep `.env` files and credentials out of version control.

## API

- `GET /api/health` — API process health.
- `GET /api/analytics/overview` — MongoDB-derived application, status, interview, and six-month trend metrics for the dashboard.
- `GET /api/applications?status=Applied&q=engineer&page=1&limit=25&sortBy=appliedAt&sortOrder=desc` — list persisted applications, optionally filtered by status and company/role search. Pages start at 1 and are capped at 1000; `limit` defaults to 25 and is capped at 100. Sorting is restricted to `updatedAt`, `appliedAt`, `company`, or `role`, in `asc` or `desc` order.
- `POST /api/applications` — create an application.
- `GET /api/applications/:applicationId` — read an application and its interviews.
- `PATCH /api/applications/:applicationId` — update application fields.
- `DELETE /api/applications/:applicationId` — delete an application and its embedded interviews.
- `POST /api/applications/:applicationId/interviews` — schedule an interview.
- `PATCH /api/applications/:applicationId/interviews/:interviewId` — update an interview.
- `DELETE /api/applications/:applicationId/interviews/:interviewId` — remove an interview.

Successful reads, creates, and updates use a `{ "data": ... }` envelope; application lists also include pagination metadata in `meta` (`page`, `limit`, `hasMore`). Deletes return `204 No Content`. List queries have a two-second MongoDB execution-time limit. Errors use `{ "error": { "code": "...", "message": "...", "details": [...] } }` where field-level details apply. Application statuses are `Applied`, `Interviewing`, `Offer`, `Rejected`, and `Withdrawn`.

The dashboard's **Shortlisted** total represents applications in `Interviewing`. Charts and overview totals come from MongoDB aggregation through `/api/analytics/overview`; they are not populated with sample records.

## Screenshots

Screenshots are not included yet. After starting the app with a local MongoDB database, capture the dashboard, filtered application list, interview manager, and a narrow/mobile viewport. Use only non-sensitive records in the database, remove company/contact details before sharing, and save images under `docs/screenshots/`. Reference committed images from this README with relative links such as `![Dashboard](docs/screenshots/dashboard.png)`.

## Code0 AI usage

ApplyTrack has no in-app AI feature or Code0 runtime integration. Code0 is an optional development assistant in VS Code: use it to explain the code, propose a scoped change, or help diagnose a test failure, then review the resulting diff and run the relevant checks. Do not include MongoDB URIs, credentials, or real applicant/interview notes in prompts.
