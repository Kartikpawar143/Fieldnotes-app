<a id="top"></a>

<p align="center">
  <a href="https://github.com/Kartikpawar143/Fieldnotes-app">
    <img src="https://raw.githubusercontent.com/Kartikpawar143/Fieldnotes-app/main/frontend/public/images/fieldnotes-logo.png" alt="Fieldnotes logo" width="80" height="80"/>
  </a>
</p>

<h1 align="center">Fieldnotes — Technical Interview Preparation Platform</h1>

<p align="center">
  A dark, focused technical learning platform for interview preparation and certification study. Department metadata and learning content are stored in versioned JSON, served by a FastAPI backend, and rendered by a React + Vite + TypeScript frontend styled with Tailwind CSS. Supabase handles email/password authentication, user profiles, and per-user learning data. A Capacitor 8 Android shell wraps the production frontend for mobile access.
</p>

<p align="center">
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=white" alt="React"/></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript"/></a>
  <a href="https://vitejs.dev/"><img src="https://img.shields.io/badge/Vite-5-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite"/></a>
  <a href="https://tailwindcss.com/"><img src="https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS"/></a>
</p>

<p align="center">
  <a href="https://fastapi.tiangolo.com/"><img src="https://img.shields.io/badge/FastAPI-0.165-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI"/></a>
  <a href="https://www.python.org/"><img src="https://img.shields.io/badge/Python-3.10%2B-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python"/></a>
  <a href="https://supabase.com/"><img src="https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase"/></a>
  <a href="https://www.docker.com/"><img src="https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker"/></a>
</p>

<p align="center">
  <a href="https://github.com/Kartikpawar143/Fieldnotes-app">🔗 Repository</a> &nbsp;|&nbsp;
  <a href="#quick-start">🚀 Quick Start</a> &nbsp;|&nbsp;
  <a href="#manual-installation">🛠 Manual Installation</a> &nbsp;|&nbsp;
  <a href="#docker-installation">🐳 Docker Installation</a> &nbsp;|&nbsp;
  <a href="#documentation">📚 Documentation</a>
</p>

---

## Documentation

<div align="center">

<a href="#overview" style="display:inline-block; padding:8px 14px; margin:4px 6px; background:#0f172a; color:#fff; text-decoration:none; border-radius:6px; border:1px solid #334155; font-size:14px;">Overview</a>
<a href="#quick-start" style="display:inline-block; padding:8px 14px; margin:4px 6px; background:#0f172a; color:#fff; text-decoration:none; border-radius:6px; border:1px solid #334155; font-size:14px;">Quick Start</a>
<a href="#manual-installation" style="display:inline-block; padding:8px 14px; margin:4px 6px; background:#0f172a; color:#fff; text-decoration:none; border-radius:6px; border:1px solid #334155; font-size:14px;">Manual Installation</a>
<a href="#docker-installation" style="display:inline-block; padding:8px 14px; margin:4px 6px; background:#0f172a; color:#fff; text-decoration:none; border-radius:6px; border:1px solid #334155; font-size:14px;">Docker Installation</a>
<a href="#environment-configuration" style="display:inline-block; padding:8px 14px; margin:4px 6px; background:#0f172a; color:#fff; text-decoration:none; border-radius:6px; border:1px solid #334155; font-size:14px;">Environment Configuration</a>
<a href="#supabase-setup" style="display:inline-block; padding:8px 14px; margin:4px 6px; background:#0f172a; color:#fff; text-decoration:none; border-radius:6px; border:1px solid #334155; font-size:14px;">Supabase Setup</a>
<a href="#features" style="display:inline-block; padding:8px 14px; margin:4px 6px; background:#0f172a; color:#fff; text-decoration:none; border-radius:6px; border:1px solid #334155; font-size:14px;">Features</a>
<a href="#architecture" style="display:inline-block; padding:8px 14px; margin:4px 6px; background:#0f172a; color:#fff; text-decoration:none; border-radius:6px; border:1px solid #334155; font-size:14px;">Architecture</a>
<a href="#production-deployment" style="display:inline-block; padding:8px 14px; margin:4px 6px; background:#0f172a; color:#fff; text-decoration:none; border-radius:6px; border:1px solid #334155; font-size:14px;">Production Deployment</a>
<a href="#android-application" style="display:inline-block; padding:8px 14px; margin:4px 6px; background:#0f172a; color:#fff; text-decoration:none; border-radius:6px; border:1px solid #334155; font-size:14px;">Android Application</a>
<a href="#api-documentation" style="display:inline-block; padding:8px 14px; margin:4px 6px; background:#0f172a; color:#fff; text-decoration:none; border-radius:6px; border:1px solid #334155; font-size:14px;">API Documentation</a>
<a href="#testing" style="display:inline-block; padding:8px 14px; margin:4px 6px; background:#0f172a; color:#fff; text-decoration:none; border-radius:6px; border:1px solid #334155; font-size:14px;">Testing</a>
<a href="#troubleshooting" style="display:inline-block; padding:8px 14px; margin:4px 6px; background:#0f172a; color:#fff; text-decoration:none; border-radius:6px; border:1px solid #334155; font-size:14px;">Troubleshooting</a>
<a href="#contributing" style="display:inline-block; padding:8px 14px; margin:4px 6px; background:#0f172a; color:#fff; text-decoration:none; border-radius:6px; border:1px solid #334155; font-size:14px;">Contributing</a>

</div>

## Overview

Fieldnotes is a self-contained technical interview preparation platform. All learning content — Linux, AWS Cloud, Azure Administration, and AZ-900 certification material — lives in version-controlled JSON files and is served by read-only FastAPI endpoints. Guests can browse everything without an account. An account is only required to save bookmarks, learning progress, lab results, and practice results.

Key facts:

- **Backend:** FastAPI (Python), JSON content store, Supabase JWT verification
- **Frontend:** React 18 + TypeScript + Vite + Tailwind CSS
- **Auth:** Supabase Auth (email/password), Row Level Security
- **Mobile:** Capacitor 8 Android WebView loading the production frontend
- **Auth requirement:** Public learning endpoints require no account; saving data requires sign-in

## Quick Start

Fieldnotes provides two launch scripts — the easiest way to start the application locally. Open **two terminals** from the repository root and keep both running.

### Terminal 1 — Start Backend

From the repository root:

```bash
./run-backend.sh
```

The script checks Python availability, creates `backend/.venv` if missing, installs Python dependencies, and starts the FastAPI server with Uvicorn on port **8000** by default. Override with `BACKEND_HOST` and `BACKEND_PORT`.

| URL | Purpose |
|-----|---------|
| `http://127.0.0.1:8000` | Backend API |
| `http://127.0.0.1:8000/docs` | Swagger UI |
| `http://127.0.0.1:8000/api/health` | Health check |

### Terminal 2 — Start Frontend

Open another terminal from the repository root:

```bash
./run-frontend.sh
```

The script checks npm availability, installs frontend dependencies if `node_modules` is missing, and starts the Vite development server on port **3000** by default. Override with `FRONTEND_HOST` and `FRONTEND_PORT`.

| URL | Purpose |
|-----|---------|
| `http://localhost:3000` | Frontend application |

### Important notes

- Both terminal sessions must remain running while you use the app.
- Configure required environment variables (see [Environment Configuration](#environment-configuration)) before launching.
- These scripts do not create Supabase projects or configure credentials.
- The scripts are Bash scripts. Windows users should use Git Bash or WSL, or follow the manual PowerShell installation steps below.

## Manual Installation

Fieldnotes provides two existing launch scripts for the easiest local development experience. Alternatively, you can install and start the frontend and backend manually. Both approaches are documented below.

### A. Recommended — Existing Launch Scripts

#### Backend

Run from the repository root:

```bash
./run-backend.sh
```

The script:

- Checks Python availability
- Creates `backend/.venv` if missing (or rebuilds an incomplete one)
- Installs Python dependencies from `backend/requirements.txt`
- Starts Uvicorn serving `app.main:app` on port **8000** by default

Override the host and port with `BACKEND_HOST` and `BACKEND_PORT`.

#### Frontend

Open another terminal from the repository root:

```bash
./run-frontend.sh
```

The script:

- Checks npm availability
- Installs frontend dependencies if `node_modules` is missing
- Starts the Vite development server on port **3000** by default

Override the host and port with `FRONTEND_HOST` and `FRONTEND_PORT`.

#### Ubuntu/Debian troubleshooting

If the backend script reports missing virtual environment support:

```bash
sudo apt update
sudo apt install -y python3-venv python3-pip
```

This is needed only if Python virtual environment support is missing. Then run `./run-backend.sh` again.

### B. Traditional Manual Installation

Use this approach if you prefer to control each step, or if the launch scripts are unavailable.

<details>
<summary><strong>Step 1 — Prerequisites</strong></summary>

Verify the following tools are installed:

| Tool | Minimum version |
|------|-----------------|
| Git | 2.x |
| Node.js | 20+ |
| npm | Bundled with Node |
| Python | 3.10+ |
| pip | Bundled with Python |

</details>

<details>
<summary><strong>Step 2 — Clone repository</strong></summary>

```bash
git clone https://github.com/Kartikpawar143/Fieldnotes-app.git
cd Fieldnotes-app
```

</details>

<details>
<summary><strong>Step 3 — Configure frontend environment</strong></summary>

Copy the frontend example file:

```bash
cp frontend/.env.example frontend/.env
```

Then edit `frontend/.env` with your Supabase project values.

| Variable | Required | Purpose | Example |
|----------|----------|---------|---------|
| `VITE_SUPABASE_URL` | Yes | Supabase project URL | `https://YOUR_PROJECT_REF.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Yes | Supabase anon/publishable key (public browser value) | `sb_publishable_...` or anon key |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | No | Alternate publishable key | `sb_publishable_...` |
| `VITE_API_BASE_URL` | No | Production API base URL; unset locally to use Vite's `/api` proxy | `https://fieldnotes-swr1.onrender.com` |
| `VITE_API_PROXY` | No | Vite proxy target for local development | `http://127.0.0.1:8000` |

These are public browser values. Never put the database password, `service_role` key, or any Supabase secret in a `VITE_*` variable.

Never overwrite an existing `.env` that already contains credentials.

</details>

<details>
<summary><strong>Step 4 — Configure backend environment</strong></summary>

Copy the backend example file:

```bash
cp backend/.env.example backend/.env
```

Then edit `backend/.env` with your values.

| Variable | Required | Purpose | Example |
|----------|----------|---------|---------|
| `DATABASE_URL` | No* | PostgreSQL connection string (content is JSON-backed; only needed if you use the SQLAlchemy layer) | `postgresql+psycopg://USER:PASSWORD@HOST:5432/DB` |
| `SUPABASE_URL` | Yes | Supabase project URL | `https://YOUR_PROJECT_REF.supabase.co` |
| `SUPABASE_JWT_AUDIENCE` | Yes | JWT audience claim | `authenticated` |
| `SUPABASE_JWT_SECRET` | No | Legacy HS256 projects only; do not set on ES256/RS256 projects | (leave blank) |
| `CORS_ORIGINS` | Yes | Comma-separated allowed browser origins | `http://localhost:3000,http://127.0.0.1:3000` |

\* `DATABASE_URL` is required by the SQLAlchemy engine at import time but the learning content is JSON-backed, so the API functions without a live database for read-only endpoints.

Never overwrite an existing `.env` that already contains credentials.

</details>

<details>
<summary><strong>Step 5 — Backend installation</strong></summary>

Linux/macOS:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

Windows PowerShell:

```powershell
cd backend
py -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

</details>

<details>
<summary><strong>Step 6 — Start backend</strong></summary>

```bash
uvicorn app.main:app --reload
```

Working directory: `backend/` (with virtualenv activated).

- API: `http://127.0.0.1:8000`
- Swagger UI: `http://127.0.0.1:8000/docs`
- Health: `http://127.0.0.1:8000/api/health`

</details>

<details>
<summary><strong>Step 7 — Frontend installation</strong></summary>

Open a separate terminal:

```bash
cd frontend
npm ci
```

`npm ci` installs exactly the versions recorded in `frontend/package-lock.json`. Use `npm install` as an alternative when the lockfile is not available.

</details>

<details>
<summary><strong>Step 8 — Start frontend</strong></summary>

```bash
npm run dev
```

Working directory: `frontend/`.

- Frontend: `http://localhost:3000`
- Vite proxies `/api` requests to `http://127.0.0.1:8000`

</details>

<details>
<summary><strong>Step 9 — Verify installation</strong></summary>

- Open `http://localhost:3000` in your browser
- Confirm backend health: `curl http://127.0.0.1:8000/api/health`
- Open Swagger docs: `http://127.0.0.1:8000/docs`

Common startup issues:

- **Backend fails to start:** Ensure `python3-venv` is installed (see Ubuntu troubleshooting above).
- **Frontend fails to connect to API:** Confirm `VITE_API_PROXY` points to the running backend and both terminals are active.
- **Port conflict:** Change `BACKEND_PORT`/`FRONTEND_PORT` or the relevant environment variables.

</details>

## Docker Installation

The repository already includes Docker configuration. Do not create duplicate Docker files or another Compose architecture.

### Configuration audit

| File | Purpose |
|------|---------|
| `docker-compose.yml` | Defines `backend`, `frontend`, and `db` (PostgreSQL) services |
| `backend/Dockerfile` | Python 3.12-slim image; installs `requirements.txt`; runs Uvicorn on port 8000 |
| `frontend/Dockerfile` | Multi-stage Node 22-alpine build; builds `dist`; runs Vite dev mode |
| `frontend/.dockerignore` | Excludes `node_modules`, `dist`, `.env*`, logs, git |

### Important notes

- **Local PostgreSQL is not required.** Fieldnotes learning content is JSON-backed. Supabase is cloud-hosted and provides authentication and user data. The `db` service in `docker-compose.yml` is only needed if you intend to use the SQLAlchemy/`DATABASE_URL` layer directly.
- The frontend Dockerfile builds production assets (`npm run build`) but starts **Vite development mode** (`npm run dev`). This is intentional for local development; for production, deploy through Vercel (see [Production Deployment](#production-deployment)).

### Prerequisites

- Docker Engine
- Docker Compose (v2, `docker compose`)

### Steps

<details>
<summary><strong>Step 1 — Clone repository</strong></summary>

```bash
git clone https://github.com/Kartikpawar143/Fieldnotes-app.git
cd Fieldnotes-app
```

</details>

<details>
<summary><strong>Step 2 — Configure environment variables</strong></summary>

Create `backend/.env` from `backend/.env.example` and `frontend/.env` from `frontend/.env.example` (see [Environment Configuration](#environment-configuration)).

The Compose file references:

- `backend/.env` (backend service)
- `frontend/.env` (frontend service)
- `.env.supabase` (PostgreSQL service, optional)

Never commit real credentials.

</details>

<details>
<summary><strong>Step 3 — Validate Compose configuration</strong></summary>

```bash
docker compose config
```

</details>

<details>
<summary><strong>Step 4 — Build images</strong></summary>

```bash
docker compose build
```

</details>

<details>
<summary><strong>Step 5 — Start containers</strong></summary>

```bash
docker compose up -d
```

Services:

| Container | Port |
|-----------|------|
| `fieldnotes-backend` | `8000` |
| `fieldnotes-frontend` | `3000` |
| `fieldnotes-db` (optional) | `5432` |

</details>

<details>
<summary><strong>Step 6 — Check container status</strong></summary>

```bash
docker compose ps
```

</details>

<details>
<summary><strong>Step 7 — Inspect logs</strong></summary>

```bash
docker compose logs -f
```

Service-specific logs:

```bash
docker compose logs -f backend
docker compose logs -f frontend
```

</details>

<details>
<summary><strong>Step 8 — Health checks</strong></summary>

- Backend health: `curl http://127.0.0.1:8000/api/health`
- Swagger UI: `http://127.0.0.1:8000/docs`
- Frontend: `http://localhost:3000`

</details>

<details>
<summary><strong>Step 9 — Restart containers</strong></summary>

```bash
docker compose restart
```

Restart a single service:

```bash
docker compose restart backend
```

</details>

<details>
<summary><strong>Step 10 — Stop containers</strong></summary>

```bash
docker compose down
```

Remove named volumes too:

```bash
docker compose down -v
```

</details>

<details>
<summary><strong>Step 11 — Rebuild after code changes</strong></summary>

```bash
docker compose up -d --build
```

</details>

## Environment Configuration

### Variable reference

| Variable | Service | Purpose | Required | Example |
|----------|---------|---------|----------|---------|
| `VITE_SUPABASE_URL` | Frontend | Supabase project URL (public browser value) | Yes | `https://YOUR_PROJECT_REF.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Frontend | Supabase anon/publishable key (public browser value) | Yes | `sb_publishable_...` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Frontend | Alternate publishable key | No | `sb_publishable_...` |
| `VITE_API_BASE_URL` | Frontend | Production API base URL; unset locally to use Vite `/api` proxy | No | `https://fieldnotes-swr1.onrender.com` |
| `VITE_API_PROXY` | Frontend | Vite proxy target for local development | No | `http://127.0.0.1:8000` |
| `DATABASE_URL` | Backend | PostgreSQL connection string (content is JSON-backed) | No* | `postgresql+psycopg://USER:PASSWORD@HOST:5432/DB` |
| `SUPABASE_URL` | Backend | Supabase project URL | Yes | `https://YOUR_PROJECT_REF.supabase.co` |
| `SUPABASE_JWT_AUDIENCE` | Backend | JWT audience claim | Yes | `authenticated` |
| `SUPABASE_JWT_SECRET` | Backend | Legacy HS256 projects only | No | (leave blank) |
| `CORS_ORIGINS` | Backend | Comma-separated allowed browser origins | Yes | `http://localhost:3000,http://127.0.0.1:3000` |
| `FRONTEND_PORT` | Runtime | Frontend dev server port | No | `3000` |
| `BACKEND_PORT` | Runtime | Backend Uvicorn port | No | `8000` |
| `FRONTEND_HOST` | Runtime | Frontend dev server host | No | `0.0.0.0` |
| `BACKEND_HOST` | Runtime | Backend Uvicorn host | No | `0.0.0.0` |
| `CAPACITOR_SERVER_URL` | Runtime | HTTPS Vercel production origin for Android WebView | No | `https://fieldnotes.vercel.app` |
| `RENDER_API_BASE_URL` | Runtime | Render API origin used by GitHub Actions workflow | No | `https://fieldnotes-swr1.onrender.com` |

\* `DATABASE_URL` is required by the SQLAlchemy engine at import time, but learning content is JSON-backed, so read-only API endpoints function without a live database.

### Security requirements

- **Never publish real secrets.** `.env` files must not be committed.
- **Public browser values only in `VITE_*` variables.** The database URL, database password, JWT secret, and `service_role` key stay in the backend environment.
- Never put `service_role` keys or Supabase secrets in `VITE_*` variables or frontend code.
- Never expose private JWT secrets.

### Configuration precedence

1. `backend/.env` and `frontend/.env` take effect when running locally via launch scripts or manually.
2. Docker Compose mounts `backend/.env` and `frontend/.env` via `env_file`.
3. Production platforms (Vercel, Render, GitHub Actions) use their own settings UI or repository variables.

## Supabase Setup

### 1. Configure the frontend environment

```bash
cp frontend/.env.example frontend/.env
```

Set the public Supabase project values:

```dotenv
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY
```

`VITE_SUPABASE_PUBLISHABLE_KEY` is also accepted in place of `VITE_SUPABASE_ANON_KEY`. These are public browser values. Never put the database password, `service_role` key, or any Supabase secret key in a `VITE_*` variable or in frontend code.

### 2. Configure Supabase Auth

In the Supabase dashboard:

1. Enable the Email provider under **Authentication → Providers**.
2. Set **Site URL** to `http://localhost:3000` for local development.
3. Add these **Redirect URLs** (and the production equivalents when deploying):
   - `http://localhost:3000/verify-email`
   - `http://localhost:3000/reset-password`
4. Configure the email templates/sender. The default Supabase mailer is rate-limited and intended for testing; connect a real SMTP provider before production.
5. Decide whether email confirmation is required. If it is enabled, new users see the email verification state before they can sign in. Fieldnotes handles both modes, and never assumes a session exists before verification.

### 3. Create the profile table and policies

Apply the SQL migrations in [`supabase/migrations/`](supabase/migrations) in order in the Supabase SQL editor (or with the Supabase CLI):

- `0001_user_profiles.sql` creates `public.user_profiles` for a new project, enables row-level security, adds owner-only select/insert/update policies, and keeps profile rows in sync with new Auth users.
- `0002_align_user_profiles.sql` upgrades a `user_profiles` table created earlier from the dashboard: it adds the missing `email` column, table grants, INSERT policy, length guard, and the hardened sign-up trigger. It is idempotent and never drops data.
- `0003_user_learning_data.sql` creates `public.user_learning_data`, a per-user JSONB store for bookmarks, learning progress, AZ-900 progress, AWS lab progress, Azure scenario progress, and saved practice results, with owner-only RLS policies.

The frontend only ever sends the user ID from the verified Supabase session. The RLS policies independently enforce `auth.uid() = id` for profiles and `auth.uid() = user_id` for learning data, so a tampered client cannot read or write another user's data.

Personal data is written to `user_learning_data` per category. On sign-in it is restored from Supabase, and on the first sign-in of a browser it can claim data left by the earlier localStorage-only version instead of losing it. Guests never write account data: save actions open the sign-up prompt, and UI preferences such as theme and sidebar state stay in localStorage.

If the table already existed from an earlier setup, confirm the migration is fully applied. The `authenticated` role needs table privileges as well as RLS policies:

```sql
select has_table_privilege('authenticated', 'public.user_profiles', 'SELECT') as can_select,
       has_table_privilege('authenticated', 'public.user_profiles', 'INSERT') as can_insert,
       has_table_privilege('authenticated', 'public.user_profiles', 'UPDATE') as can_update;
```

All three must return `true`. If they don't, re-run the migrations in the SQL editor. The account page still lets you sign in when profile access is unavailable, but it will show a profile notice instead of your saved details.

### 4. Configure the backend for token verification

Add the Supabase keys to your existing `backend/.env` (see `backend/.env.example` for the full list). Do not overwrite an existing `.env` that already contains your database connection.

Set `SUPABASE_URL` and keep `SUPABASE_JWT_AUDIENCE=authenticated`. Asymmetric Supabase projects are verified automatically against the project's public JWKS (`/auth/v1/.well-known/jwks.json`) with key-rotation support. Legacy HS256 projects can also set `SUPABASE_JWT_SECRET`; never set it on a project that uses asymmetric signing. The backend dependency in `backend/app/core/auth.py` verifies the signature, issuer, audience, expiry, and signing algorithm before returning a user; `GET /api/auth/me` demonstrates it. Existing public learning endpoints remain public.

The currently configured Supabase project signs access tokens with **ES256** and exposes a JWKS key, so no JWT secret is required in `backend/.env`.

### Auth behavior

- Sessions are restored after a refresh, and an auth state listener keeps the UI in sync.
- “Remember me” keeps the session in `localStorage`; unchecking it uses `sessionStorage` so closing the tab ends the session.
- Authenticated visitors who open `/` are sent directly to `/dashboard`; the landing page is never painted first. Guests continue to see the landing page.
- `/dashboard` is a protected navigation placeholder. The authenticated workspace navigation shows **Dashboard** instead of **Home**, while guests keep **Home**.
- The standalone theme toggle is shown to guests. Signed-in users find the same theme toggle inside their profile menu, so there is only one theme state and provider.
- Unauthenticated visits to `/account`, `/progress`, or `/dashboard` redirect to `/login` with a `next` path; authenticated visits to login/signup redirect to the dashboard or a safe `next` path.
- Password reset links open `/reset-password`, and sign-up confirmation links open `/verify-email`.
- Profile reads and updates are scoped to the signed-in user; the account page lets you edit your display name.
- Public learning pages, topics, questions, diagrams, lessons, and scenarios need no account. Bookmarking, marking progress, saving lab/scenario results, and saving practice results require one.
- Signed-in users see a profile menu beside the theme toggle with My Profile, My Learning Progress, My Bookmarks, and Sign Out. Signing out returns to the public homepage.
- Guests attempting a save action see one reusable prompt with Create Free Account, Log In, and Continue Exploring. The intended page is preserved through sign-up or login.

### Security considerations

- **HTTPS is required in production.** The Vercel and Render production origins must use HTTPS. Passwords, access tokens, refresh tokens, and reset links must never travel over plain HTTP outside localhost. Update `CORS_ORIGINS`, Supabase **Site URL**, and redirect URLs to the HTTPS origins.
- Only public Supabase values (`VITE_SUPABASE_URL`, the anon/publishable key) reach the browser. The database URL, database password, JWT secret, and `service_role` key stay in the backend environment.
- The FastAPI auth dependency derives the user ID exclusively from a verified JWT `sub` claim. Ownership checks never trust a user ID from a request body.
- Supabase row-level security stays enabled on every application table. Policies require `auth.uid() = user_id` (or `id` for profiles); do not disable RLS to make a client query work.
- CORS is an explicit origin allowlist from `CORS_ORIGINS`, and only `Accept`, `Authorization`, and `Content-Type` request headers are allowed.
- Passwords are handled entirely by Supabase Auth and are never stored by Fieldnotes. Access tokens are kept by the Supabase client in browser storage; they are never logged.
- Email verification is never bypassed. Rate-limit and invalid-credential errors are surfaced to the user without revealing whether an account exists beyond what Supabase itself returns.

### Verify authentication changes

```bash
cd frontend && npm run test:auth && npm run build
cd ../backend && source .venv/bin/activate && pytest tests/test_auth.py
```

Registration, login, logout, password reset, and session restoration require a configured Supabase project and have not been exercised against a live project in this repository's automated tests.

## Features

<div style="display:flex; flex-wrap:wrap; gap:12px; justify-content:center; margin:16px 0;">

<div style="border:1px solid #334155; border-radius:8px; padding:16px; width:280px; background:#0f172a;">
<h4 style="margin:0 0 8px 0; color:#fff;">Linux Administration</h4>
<p style="margin:0 0 10px 0; color:#94a3b8; font-size:14px;">Topics, interview questions, command reference, and visual learning for Linux systems.</p>
<a href="#features" style="color:#60a5fa; text-decoration:none; font-size:13px;">Topics · Questions · Commands · Copilot</a>
</div>

<div style="border:1px solid #334155; border-radius:8px; padding:16px; width:280px; background:#0f172a;">
<h4 style="margin:0 0 8px 0; color:#fff;">AWS Cloud</h4>
<p style="margin:0 0 10px 0; color:#94a3b8; font-size:14px;">14 topic guides, 112 interview questions, 12 architecture diagrams, and 12 troubleshooting labs.</p>
<a href="#features" style="color:#60a5fa; text-decoration:none; font-size:13px;">Topics · Questions · Visual · Labs</a>
</div>

<div style="border:1px solid #334155; border-radius:8px; padding:16px; width:280px; background:#0f172a;">
<h4 style="margin:0 0 8px 0; color:#fff;">Azure Administration</h4>
<p style="margin:0 0 10px 0; color:#94a3b8; font-size:14px;">14 topics, 84 interview questions, 10 diagrams, and 8 simulated troubleshooting labs.</p>
<a href="#features" style="color:#60a5fa; text-decoration:none; font-size:13px;">Topics · Questions · Scenarios · Visual</a>
</div>

<div style="border:1px solid #334155; border-radius:8px; padding:16px; width:280px; background:#0f172a;">
<h4 style="margin:0 0 8px 0; color:#fff;">AZ-900 Certification</h4>
<p style="margin:0 0 10px 0; color:#94a3b8; font-size:14px;">Independent Azure Fundamentals course with 20 sections, 40 lessons, and a 100-question practice bank.</p>
<a href="#features" style="color:#60a5fa; text-decoration:none; font-size:13px;">Course · Lessons · Practice · Mock exams</a>
</div>

<div style="border:1px solid #334155; border-radius:8px; padding:16px; width:280px; background:#0f172a;">
<h4 style="margin:0 0 8px 0; color:#fff;">Linux Copilot</h4>
<p style="margin:0 0 10px 0; color:#94a3b8; font-size:14px;">Browser-based terminal simulator with allowlisted commands and an in-memory virtual filesystem.</p>
<a href="#features" style="color:#60a5fa; text-decoration:none; font-size:13px;">Simulator · Exercises · Virtual FS</a>
</div>

<div style="border:1px solid #334155; border-radius:8px; padding:16px; width:280px; background:#0f172a;">
<h4 style="margin:0 0 8px 0; color:#fff;">User Data & Progress</h4>
<p style="margin:0 0 10px 0; color:#94a3b8; font-size:14px;">Bookmarks, learning progress, lab results, and practice results stored per-user in Supabase with RLS.</p>
<a href="#features" style="color:#60a5fa; text-decoration:none; font-size:13px;">Bookmarks · Progress · Supabase · RLS</a>
</div>

<div style="border:1px solid #334155; border-radius:8px; padding:16px; width:280px; background:#0f172a;">
<h4 style="margin:0 0 8px 0; color:#fff;">Authentication</h4>
<p style="margin:0 0 10px 0; color:#94a3b8; font-size:14px;">Email/password auth via Supabase, protected routes, session persistence, and remember-me.</p>
<a href="#features" style="color:#60a5fa; text-decoration:none; font-size:13px;">Login · Signup · Reset · Verify</a>
</div>

<div style="border:1px solid #334155; border-radius:8px; padding:16px; width:280px; background:#0f172a;">
<h4 style="margin:0 0 8px 0; color:#fff;">Android Application</h4>
<p style="margin:0 0 10px 0; color:#94a3b8; font-size:14px;">Capacitor 8 WebView shell wrapping the production frontend for mobile access.</p>
<p style="margin:0 0 10px 0; color:#94a3b8; font-size:14px;">
  <a href="frontend/public/downloads/Fieldnotes.apk" style="color:#60a5fa; text-decoration:none; font-size:13px;">⬇ Download Fieldnotes.apk</a>
</p>
<a href="#features" style="color:#60a5fa; text-decoration:none; font-size:13px;">Capacitor · WebView · Android APK</a>
</div>

</div>

### Linux

- **Linux Administration:** topic guides, interview questions, and command reference stored in `backend/app/content/linux/`
- **Linux Copilot:** browser-based terminal simulator with allowlisted commands; runs in an in-memory virtual filesystem, never the host shell
- **Visual learning:** interactive SVG diagrams for architecture, boot, filesystem, process lifecycle, networking, permissions, and monitoring

### AWS Cloud

- 14 topic guides and 112 original interview questions across beginner/intermediate/advanced
- 12 interactive SVG architecture diagrams at `/aws/visual-learning`
- 12 simulated troubleshooting labs at `/aws/troubleshooting`
- Read-only JSON content; no AWS account or credentials required

### Azure Administration & AZ-900

- 14 Azure administration topics, 84 interview questions, 8 simulated labs, 10 diagrams
- Independent AZ-900 course: 20 sections, 40 lessons, 100-question practice bank, timed mock exams
- Progress stored in browser localStorage (no login required for the course)

### Data ownership

- Supabase Auth for email/password accounts
- Row Level Security enforces `auth.uid() = user_id` on all user data
- Public learning content requires no account; saving bookmarks/progress requires sign-in

## Architecture

```mermaid
flowchart TD
    A[React + Vite Frontend<br/>port 3000] -->|API requests<br/>/api proxy| B[FastAPI Backend<br/>port 8000]
    B -->|read-only JSON| C[JSON Content<br/>backend/app/content/]
    A -->|auth + user data| D[(Supabase<br/>Auth + Postgres)]
    D -->|JWT verification| B
    style A fill:#0f172a,stroke:#60a5fa,color:#fff
    style B fill:#0f172a,stroke:#3776AB,color:#fff
    style C fill:#0f172a,stroke:#94a3b8,color:#fff
    style D fill:#0f172a,stroke:#3ECF8E,color:#fff
```

- **Frontend:** React SPA, public learning pages, authenticated save actions, Capacitor Android wrapper
- **Backend:** FastAPI, read-only JSON content APIs, Supabase JWT verification on protected routes
- **Supabase:** Auth, `user_profiles`, `user_learning_data`, Row Level Security
- **Production routing:** Vercel frontend proxies `/api/*` to Render backend

See [docs/architecture.md](docs/architecture.md) for the detailed architecture document.

## Production Deployment

### A. Vercel — Frontend

Connect this repository to Vercel with these settings:

| Setting | Value |
|---------|-------|
| Root directory | `frontend` |
| Production branch | `main` |
| Install command | `npm ci` |
| Build command | `npm run build` |
| Output directory | `dist` |

Required environment variables (Vercel Production):

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

`frontend/vercel.json` configures the Vite framework, an `/api/*` reverse proxy to `https://fieldnotes-swr1.onrender.com`, and the SPA fallback to `index.html`.

Commits pushed or merged to `main` trigger automatic deployment. Add the Vercel production origin to Supabase Auth **Site URL** and redirect allowlist.

### B. Render — Backend

Deploy the backend from this repository to Render:

| Setting | Value |
|---------|-------|
| Root directory | `backend` |
| Runtime | Python |
| Build command | `pip install -r requirements.txt` |
| Start command | `uvicorn app.main:app --host 0.0.0.0 --port $PORT` |
| Health check path | `/api/health` |

Required environment variables (Render):

- `DATABASE_URL`
- `SUPABASE_URL`
- `SUPABASE_JWT_AUDIENCE` = `authenticated`
- `CORS_ORIGINS` = the Vercel production origin (and any other allowed web origins)

Only set `SUPABASE_JWT_SECRET` for legacy HS256 Supabase projects.

Existing service URL: `https://fieldnotes-swr1.onrender.com`

Auto-deploy on commit is enabled. The root-level `render.yaml` records this configuration.

### C. Capacitor Android

The Android shell wraps the production frontend:

- Ordinary frontend changes deploy through **Vercel** and load in the installed app on restart
- Backend changes deploy through **Render**
- Native Android configuration or plugin changes require a new native build and APK
- No automatic Play Store publishing is configured; download the APK directly below

Android prerequisites:

- Node.js
- Java (Temurin 21)
- Android Studio / Android SDK
- Capacitor CLI (`@capacitor/cli`)

Build steps:

```bash
cd frontend
npm ci
npm run build
npx cap sync android
npx cap open android
```

Generate a debug APK:

```bash
cd frontend/android
./gradlew --no-daemon assembleDebug
```

The GitHub Actions workflow `.github/workflows/android-capacitor.yml` builds and smoke-tests a debug APK when Android/native configuration or Capacitor dependencies change on `main`. Required repository Actions variables:

- `CAPACITOR_SERVER_URL` — HTTPS Vercel production origin (no trailing slash)
- `RENDER_API_BASE_URL` — `https://fieldnotes-swr1.onrender.com`
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`

The workflow validates the live API, CORS for the Vercel origin, production URLs, native sync, and an emulator launch, then uploads a debug APK artifact (14-day retention).

### Download the APK

You can download the latest Fieldnotes Android APK directly and install it on any Android device:

<a href="frontend/public/downloads/Fieldnotes.apk" style="display:inline-block; margin:8px 0; padding:10px 16px; background:#0f172a; color:#fff; text-decoration:none; border-radius:6px; border:1px solid #334155; font-size:14px;">⬇ Download Fieldnotes.apk</a>

After downloading, open the file on your Android device and tap **Install**. You may need to enable **Install from unknown sources** in your device settings the first time.

The APK wraps the production frontend (served from Vercel) in a Capacitor WebView, so it loads the live Fieldnotes app and requires an internet connection to run.

## API Documentation

Read-only FastAPI endpoints are mounted under `/api`. Interactive docs are available at `http://127.0.0.1:8000/docs` when running locally.

| Method | Endpoint | Purpose | Auth |
|--------|----------|---------|------|
| GET | `/api/health` | API liveness | No |
| GET | `/api/auth/me` | Verified Supabase identity | Yes |
| GET | `/api/departments` | Department metadata | No |
| GET | `/api/linux/topics` | Linux topics | No |
| GET | `/api/linux/questions` | Linux question bank | No |
| GET | `/api/linux/questions/{slug}` | One Linux question | No |
| GET | `/api/linux/search` | Search Linux questions | No |
| GET | `/api/linux/commands` | Linux command reference | No |
| GET | `/api/linux/copilot/exercises` | Copilot exercises | No |
| GET | `/api/aws/topics` | AWS topics | No |
| GET | `/api/aws/questions` | AWS question bank | No |
| GET | `/api/aws/questions/{slug}` | One AWS question | No |
| GET | `/api/aws/visual-learning/diagrams` | AWS diagrams | No |
| GET | `/api/aws/troubleshooting/labs` | AWS labs | No |
| GET | `/api/aws/troubleshooting/labs/{slug}` | One AWS lab | No |
| GET | `/api/azure/administration/topics` | Azure topics | No |
| GET | `/api/azure/administration/questions` | Azure questions | No |
| GET | `/api/azure/administration/questions/{slug}` | One Azure question | No |
| GET | `/api/azure/administration/scenarios` | Azure scenarios | No |
| GET | `/api/azure/administration/scenarios/{slug}` | One Azure scenario | No |
| GET | `/api/azure/administration/visual-learning/diagrams` | Azure diagrams | No |
| GET | `/api/azure/az-900/course` | AZ-900 course | No |
| GET | `/api/azure/az-900/sections/{section_id}` | AZ-900 section | No |
| GET | `/api/azure/az-900/questions` | AZ-900 questions | No |

See [docs/api.md](docs/api.md) for the full API reference.

## Project structure

```text
backend/
  app/
    content/        JSON learning content (Linux, AWS, Azure, departments)
    core/           Auth (Supabase JWT verification) and database session
    routes/         API route registration under /api
    schemas/        Pydantic response models
    services/       JSON content loaders with validation
    main.py         FastAPI app, CORS, router registration
  tests/            pytest suite (API, auth, content per platform)
  requirements.txt  Python dependencies
frontend/
  src/              React + TypeScript source
  public/           Static assets (logo, images, downloads, videos)
  tests/            Frontend test modules
  package.json      Scripts and dependencies
  vite.config.ts    Vite config with /api proxy
supabase/migrations/
  0001_user_profiles.sql        user_profiles table, RLS, Auth trigger
  0002_align_user_profiles.sql  Idempotent alignment for pre-existing tables
  0003_user_learning_data.sql   Per-user JSONB learning data store
docs/
  architecture.md   Architecture overview
  api.md            API reference
.github/workflows/
  android-capacitor.yml   Debug APK build and smoke test
```

## Testing

Backend:

```bash
cd backend
source .venv/bin/activate   # or .venv\\Scripts\\Activate.ps1 on Windows
pytest
```

Frontend production build:

```bash
cd frontend
npm run build
```

Frontend test modules (run from `frontend/`):

| Script | Purpose |
|--------|---------|
| `npm run test:auth` | Authentication logic |
| `npm run test:simulator` | Linux Copilot simulator |
| `npm run test:azure` | AZ-900 progress |
| `npm run test:azure-admin` | Azure administration routes |
| `npm run test:az900-visual` | AZ-900 visual learning |
| `npm run test:aws` | AWS foundation content |
| `npm run test:aws-visual` | AWS visual learning |
| `npm run test:aws-troubleshooting` | AWS troubleshooting labs |
| `npm run test:dashboard` | Dashboard metrics |

Test prerequisites:

- Backend: Python virtual environment with `requirements.txt` installed
- Frontend: `node_modules` installed (`npm ci` or `npm install`)

Automated tests do not exercise registration/login against a live Supabase project.

## Troubleshooting

<details>
<summary><strong>Python missing</strong></summary>

Install Python 3.10+, then retry `./run-backend.sh`.

</details>

<details>
<summary><strong>python3-venv missing</strong></summary>

Ubuntu/Debian:

```bash
sudo apt update
sudo apt install -y python3-venv python3-pip
```

Then rerun `./run-backend.sh`.

</details>

<details>
<summary><strong>Virtual environment problems</strong></summary>

The backend script rebuilds an incomplete `.venv` automatically. If issues persist, remove `backend/.venv` and rerun the script.

</details>

<details>
<summary><strong>npm installation errors</strong></summary>

```bash
cd frontend
rm -rf node_modules package-lock.json
npm ci
```

</details>

<details>
<summary><strong>Port conflicts</strong></summary>

Override defaults:

```bash
BACKEND_PORT=8001 ./run-backend.sh
FRONTEND_PORT=3001 ./run-frontend.sh
```

</details>

<details>
<summary><strong>Frontend/backend connectivity</strong></summary>

- Confirm both terminals are running
- Confirm `VITE_API_PROXY` points to `http://127.0.0.1:8000`
- Test backend: `curl http://127.0.0.1:8000/api/health`

</details>

<details>
<summary><strong>CORS errors</strong></summary>

Add the frontend origin to `CORS_ORIGINS` in `backend/.env`, then restart the backend.

</details>

<details>
<summary><strong>Supabase authentication failures</strong></summary>

- Verify `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `frontend/.env`
- Verify `SUPABASE_URL` and `SUPABASE_JWT_AUDIENCE` in `backend/.env`
- Check Supabase Auth providers and redirect URLs in the dashboard

</details>

<details>
<summary><strong>Database connection errors</strong></summary>

Learning content is JSON-backed; `DATABASE_URL` is only needed for the SQLAlchemy layer. Read-only API endpoints work without a live database.

</details>

<details>
<summary><strong>Docker build errors</strong></summary>

- Validate Compose: `docker compose config`
- Confirm `backend/.env` and `frontend/.env` exist
- Rebuild: `docker compose up -d --build`

</details>

<details>
<summary><strong>Docker environment-file errors</strong></summary>

The Compose file references `backend/.env`, `frontend/.env`, and `.env.supabase`. Create them from the `.example` files before starting.

</details>

<details>
<summary><strong>Vercel build failures</strong></summary>

- Root directory must be `frontend`
- Install command: `npm ci`; build command: `npm run build`
- Confirm `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set in Production

</details>

<details>
<summary><strong>Render deployment failures</strong></summary>

- Root directory must be `backend`
- Start command uses `$PORT` dynamically
- Confirm `CORS_ORIGINS` includes the Vercel production origin

</details>

<details>
<summary><strong>Capacitor synchronization errors</strong></summary>

Run from `frontend/`:

```bash
npm run build
npx cap sync android
```

</details>

<details>
<summary><strong>Android build errors</strong></summary>

- Install Java 21 and Android SDK
- Open `frontend/android` in Android Studio
- Generate debug APK: `./gradlew --no-daemon assembleDebug`

</details>

## Contributing

1. Fork the repository
2. Clone your fork
3. Create a feature branch: `git checkout -b feature/your-feature`
4. Install dependencies (backend and frontend)
5. Make your changes
6. Run tests: `pytest` (backend) and `npm run build` (frontend)
7. Commit your changes
8. Push to your fork and open a pull request

No `LICENSE` file exists in this repository, so no license is granted beyond standard GitHub terms. Preserve relevant third-party attributions (e.g., the MIT-licensed ink-bleed theme engine in `frontend/src/lib/theme/ink/`).

<p align="center">
  <a href="#top">Back to top</a>
</p>
