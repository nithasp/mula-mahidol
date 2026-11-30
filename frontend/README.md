# MULA — web app

Nuxt 3 (SPA) front end of MULA. The project overview, backend flow and setup are in the
[root README](../README.md).

```bash
npm install
npm run dev        # http://localhost:3000, proxies /api/v1 to the API on :4100
```

| Variable | Default | |
| --- | --- | --- |
| `API_PROXY_TARGET` | `http://localhost:4100` | Where the dev server forwards `/api/v1` |
| `API_ORIGIN` | empty (same origin) | API origin baked into a build, e.g. `https://api.example.com` |
| `AUTO_DEMO_LOGIN` | `true` | `false` sends visitors without a session to the login page instead of the demo account |
| `TARGET` | `dev` | `dev`, `stg`, `uat` or `prd`, shown as the version on the login page |

## Where things are

| | |
| --- | --- |
| `stores/auth.ts` | Session: access token in memory, refresh through the HttpOnly cookie, guest (demo) entry, logout |
| `middleware/auth.global.ts` | Signs a visitor without a session in as the demo account; keeps the login page for signed-out users |
| `plugins/axios.js` | Adds the access token to every call, renews it once on a 401, then retries |
| `core/services/` | One composable per API area; `graphql.ts` posts GraphQL through the same client |
| `composables/useLookups.ts` | Option lists (terms, subjects, instructors, rooms…) fetched once and shared |
| `pages/` | Manage Subjects, Schedule (timetable), Evaluation (list + grade sheet), Student Schedule, Login |
