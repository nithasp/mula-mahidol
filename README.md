# MULA — Teaching & Education Services, Faculty of Liberal Arts, Mahidol University

<p align="center">
  <img src="docs/images/login.png" alt="Login page" width="49%" />
  <img src="docs/images/manage-subjects.png" alt="Manage Subjects dashboard" width="49%" />
</p>
<p align="center">
  <img src="docs/images/schedule.png" alt="Weekly teaching timetable" width="32.4%" />
  <img src="docs/images/evaluation.png" alt="Grade sheet" width="32.4%" />
  <img src="docs/images/student-schedule.png" alt="Student class schedule" width="32.4%" />
</p>

Plan each semester's subject offerings, build the weekly teaching timetable without double-booking an
instructor or a room, enter and approve grades, and publish the class schedule students read — in Thai or
English.

## Summary

| | |
| --- | --- |
| **Frontend** | Nuxt 3 (Vue 3, SPA), Nuxt UI, Pinia, Tailwind CSS, vue-i18n (TH/EN) — `frontend` |
| **Backend** | Node.js, Express 5, PostgreSQL, JWT; REST for auth, files and CRUD + GraphQL (Apollo) for every data type — `backend` |
| **Auth** | Username and password. Access token (15 min, kept in memory) + rotating refresh token in an HttpOnly cookie. Every API call needs the access token, GraphQL and file downloads included. |
| **Guest entry** | A visitor with no session is signed in as the seeded demo officer and lands on Manage Subjects — on every newly opened tab. Logging out shows the login and register pages. |
| **Roles** | `staff` (academic officer) and `admin` maintain master data, run the timetable and approve grades; `teacher` grades only the sections they teach. |
| **File storage** | Profile photos and grading attachments go through one storage service: local disk in development, Cloudflare R2 with one env switch. |
| **Data integrity** | PostgreSQL exclusion constraints refuse a double-booked instructor or room, even under concurrent requests. |
| **API tools** | Altair GraphQL explorer at `/altair` (already signed in as the demo account), Swagger UI at `/docs`. |

## Run it locally

Needs Node.js 22+ and Docker.

```bash
# API — http://localhost:4100
cd backend
cp .env.example .env     # set PASSWORD_PEPPER and TOKEN_SECRET (32+ characters each)
docker compose up -d     # PostgreSQL on 127.0.0.1:5436, Adminer on 127.0.0.1:8083
npm install
npm run migrate:up
npm run seed             # every mock record the pages use (see below)
npm run watch

# Web app — http://localhost:3000 (proxies /api to :4100)
cd frontend
npm install
npm run dev
```

Open <http://localhost:3000>: it goes straight to Manage Subjects as the demo officer.

| URL | |
| --- | --- |
| <http://localhost:3000> | Web app |
| <http://localhost:4100/altair> | Altair, already signed in as the demo account, sample operations open as tabs |
| <http://localhost:4100/docs> | REST reference (Swagger UI) |
| <http://localhost:8083> | Adminer (server `postgres`, user `mula_user`, database `mula_dev`) |

**Mock data.** `npm run seed` rebuilds it from scratch (run it again any time to reset the demo): 8 terms on the
Thai calendar (current: first semester 2569), 31 subjects, 18 instructors, 13 rooms, 200 students, 71 sections —
58 placed on a clash-free timetable and 13 left to plan — 2,300 enrolments with scores, grade sheets in every
workflow state, and sample TQF.5 reports stored as attachments.

**Accounts.** The seed creates `demo` (staff), `admin`, and `teacher01`–`teacher03` (linked to instructors).
Their passwords are `DEMO_PASSWORD`, `ADMIN_PASSWORD` and `TEACHER_PASSWORD` from `.env`; leave them empty and the
seed generates and prints them once. Guest entry needs no password; registering creates a `REGISTER_ROLE` account
(`staff` by default, never `admin`).

## Backend flow

### 1. Sign-in, tokens and guest entry

```
POST /api/v1/auth/login | register | demo
        │  bcrypt check (HMAC-SHA256 pepper, then bcrypt)
        ▼
{ user, accessToken }            → kept in memory by the web app, sent as  Authorization: Bearer …
Set-Cookie: refreshToken=…       → HttpOnly, Path=/api/v1/auth, never readable from JavaScript

401 token_expired  →  POST /api/v1/auth/refresh (cookie)  →  new access token + new cookie  →  retry
```

- The refresh token rotates on every use; a retired token that comes back revokes the whole session.
- `POST /auth/demo` issues the same kind of session for the demo account, so guests still call the API with an
  access token like everyone else.
- The web app's route guard calls it for any visitor without a session. A tab opened fresh always gets it; a
  refreshed tab of someone who logged out stays on the login page (a `sessionStorage` flag, cleared on a new tab).
  Switch it off with `DEMO_LOGIN_ENABLED=false` (API) and `AUTO_DEMO_LOGIN=false` (web app).

### 2. Every request

```
Nuxt ──► /api/v1/*         REST: auth, profile, lookups, master data, sections, timetable, grading, files
     ──► /api/v1/graphql   GraphQL: the same data (the web app uses it for the timetable and the grading summary)
              │
              ▼
helmet · CORS · rate limit ─► verify JWT ─► load the account and its role from the database
              │
              ▼
controller / resolver ─► service (roles, workflow rules) ─► repository (SQL)
                                                        └► storage (local disk | Cloudflare R2)
```

The role always comes from the database, never from the token or the request, and both APIs share the same
services and zod validation, so REST and GraphQL enforce identical rules.

### 3. Teaching workflow

| Step | Page | API | What the API does |
| --- | --- | --- | --- |
| Maintain master data | Master Data | `/master-data/:kind` (CRUD), `createSubject` … `deleteTerm` | Subjects, subject groups, curricula, branches, rooms, instructors and terms. Each row carries a usage count; a record still in use cannot be deleted, a room cannot shrink below a planned class, and only one term is current |
| Offer a subject | Manage Subjects | `POST /sections`, `createSection` | Checks the room seats the class, numbers the class group, opens its grade sheet and enrols students of its year levels (standing in for the registration system) |
| Plan the week | Schedule | `PUT /sections/:id/schedule`, `assignSchedule` | Refuses a slot where the instructor or room is taken and names the clash; exclusion constraints back it up |
| Enter grades | Evaluation | `PUT /evaluations/:id/scores` | Each part is scored out of its weight; totals and A–F grades (Mahidol scale) are computed; status → `draft` |
| Submit | Evaluation | `POST /evaluations/:id/submit` | Every student needs all four scores; the section locks |
| Review | Evaluation | `POST /evaluations/:id/approve` or `/return` | Officers approve, or return it with a required comment |
| Publish | Student Schedule | `GET /sections?scheduled=true` | Filter by year, semester, category, curriculum and year level; table or weekly view; CSV export |

Every step is recorded in the sheet's history and in the audit log.

### 4. Files and Cloudflare R2

Profile photos (`PUT /users/me/avatar`) and grading attachments such as the TQF.5 report
(`POST /evaluations/:id/attachments`) go through one storage service with two drivers. The file type is read from
its bytes, not its name. To move from local disk to R2, fill these in `backend/.env` and restart:

```bash
STORAGE_DRIVER=r2
R2_ACCOUNT_ID=your_cloudflare_account_id
R2_ACCESS_KEY_ID=your_r2_access_key_id
R2_SECRET_ACCESS_KEY=your_r2_secret_access_key
R2_BUCKET=your_r2_bucket_name
```

The bucket stays private: files are streamed back through `GET /api/v1/users/:id/avatar` and
`GET /api/v1/evaluations/:id/attachments/:fileId` behind the access token. Placeholder values are refused at
startup, so a half-filled block never reaches Cloudflare.

### API surface

| | |
| --- | --- |
| **REST — auth** | `POST /auth/{register,login,demo,refresh,logout,logout-all}`, `GET /auth/me` |
| **REST — data** | `GET /lookups`, `/master-data/:kind` (CRUD; `subjects`, `subject-groups`, `curricula`, `branches`, `classrooms`, `teachers`, `terms`), `GET /schedule`, `/sections` (CRUD, `/export`, `/:id/schedule`), `/evaluations` (`/summary`, `/:id`, `/scores`, `/submit`, `/approve`, `/return`, `/export`, `/attachments`), `/users/me` (profile, avatar) |
| **GraphQL — queries** | `me`, `lookups`, `subjects`, `subjectGroups`, `curricula`, `branches`, `classrooms`, `teachers`, `terms` (paged, each with a single-record twin such as `subject`), `sections`, `section`, `timetable`, `evaluations`, `evaluation`, `evaluationSummary` |
| **GraphQL — mutations** | `create`/`update`/`delete` + `Subject`, `SubjectGroup`, `Curriculum`, `Branch`, `Classroom`, `Teacher`, `Term`; `createSection`, `updateSection`, `deleteSection`, `assignSchedule`, `clearSchedule`, `saveEvaluationScores`, `submitEvaluation`, `approveEvaluation`, `returnEvaluation`, `updateProfile` |

**Altair.** `/altair` is bundled with the API. For the Altair desktop app, import `backend/altair/mula-api.agc`
(Collections → Import) and set the `accessToken` environment variable to a token from `POST /api/v1/auth/login`.
`npm run altair:collection` regenerates the file.

### Security

- Passwords: HMAC-SHA256 pepper, then bcrypt. Login answers the same for an unknown user and a wrong password.
- Tokens: HS256 pinned on sign and verify, 15-minute access token, refresh rotation with reuse detection.
- Access: account and role re-read on every request; teachers see and grade only their own sections.
- Uploads: size caps, type sniffed from the bytes, safe object keys; downloads need the access token.
- Limits: per-IP rate limits (failed sign-ins counted separately), body size cap, GraphQL depth limit.
- Errors: validation messages for the caller's mistakes, opaque `500`s, request id on every response, audit log.

## Scripts

| Backend (`backend`) | |
| --- | --- |
| `npm run watch` / `npm run build && npm start` | Run in development / production |
| `npm run migrate:up` / `migrate:down` / `migrate:reset` | Database migrations |
| `npm run seed` (`seed:prod` from a build) | Rebuild all mock data |
| `npm test` | 78 API and unit specs against the `mula_test` database |
| `npm run lint` / `typecheck` / `format` | ESLint, TypeScript, Prettier |

| Frontend (`frontend`) | |
| --- | --- |
| `npm run dev` | Dev server with the API proxy |
| `npm run build` / `npm run generate` | SSR-less production build / static site |

## Project structure

```
backend/
├── migrations/            SQL migrations (db-migrate), incl. the exclusion constraints
├── altair/                Altair collection of the GraphQL operations
├── openapi.yaml           REST reference served at /docs
└── src/
    ├── routes/ controllers/ middleware/   REST: auth, profile, lookups, master data, sections, schedule, evaluations, docs, Altair
    ├── graphql/           schema, resolvers, error formatting, depth limit
    ├── services/          auth, master data, sections, timetable, grading, lookups
    │   └── storage/       local and R2 drivers, file sniffing
    ├── repositories/      SQL
    ├── scripts/           seed, Altair collection export
    └── tests/             API and unit specs
frontend/
├── pages/                 login, manage subjects (list + form), schedule, evaluation (list + grade sheet), student schedule, master data
├── components/            sidebar, timetable grid, assign dialog, master data form, profile modal, form controls
├── stores/auth.ts         session, token refresh, guest entry
├── middleware/            route guard (demo entry, guest-only login page)
├── plugins/axios.js       access token on every call, refresh on 401
└── core/services/         REST and GraphQL clients
```

## Deploying

- **API** — `backend/Dockerfile` (with a `railway.json` that runs the migrations before each deploy). Run
  `npm run seed:prod` once from inside the container for the demo data. Use `STORAGE_DRIVER=r2` wherever the disk
  does not survive a redeploy.
- **Web app** — calls the relative path `/api/v1`. Either serve both behind one origin (reverse proxy `/api` to
  the API), or build with `API_ORIGIN=<API origin>` and set, on the API, `ENV=production`,
  `ALLOWED_ORIGIN=<web origin>` and `PUBLIC_BASE_URL=<API origin>`.
