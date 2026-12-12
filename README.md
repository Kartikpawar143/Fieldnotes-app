# Fieldnotes — Technical Interview Preparation

A dark, focused technical learning platform built with React, Vite, TypeScript, Tailwind CSS, Anime.js 4, FastAPI, and Supabase. Department metadata and learning content are stored in JSON. Linux is the completed systems learning path; AWS Cloud is available at `/aws` with 14 topic guides and a question-library entry point; Azure administration is available at `/azure`, and the independent AZ-900 certification course is available separately at `/azure/az-900`. Supabase provides email/password authentication and user profiles; the learning content itself remains JSON-backed.

## Requirements

- Node.js 20+ and npm
- Python 3.10+

## Run locally

Open two terminals from the repository root and run the launch scripts. The services listen on localhost for local development.

```bash
./run-backend.sh
```

```bash
./run-frontend.sh
```

On Ubuntu/Debian, if the backend script reports missing virtual environment support, install it with `sudo apt update && sudo apt install -y python3-venv python3-pip`, then run the script again.

Alternatively, start each service manually as described below.

### 1. Start the API

```bash
cd backend
python -m venv .venv
source .venv/bin/activate       # Windows PowerShell: .venv\\Scripts\\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```

The API is available at <http://127.0.0.1:8000>. Interactive API docs: <http://127.0.0.1:8000/docs>.

### 2. Start the frontend

```bash
cd frontend
npm install
npm run dev
```

Open <http://localhost:3000>. Vite proxies `/api` requests to `http://127.0.0.1:8000`. To use different ports, set `FRONTEND_PORT` (default `3000`) and/or `BACKEND_PORT` before running the scripts. The frontend proxy target can be changed with `VITE_API_PROXY`; `VITE_API_BASE_URL` can point the browser directly at a deployed API.

For remote access or production, configure a web server or reverse proxy to expose the built frontend and API securely.

## Android app with Capacitor

The frontend includes Capacitor 8 and a generated Android project at `frontend/android`. Android builds keep the bundled web assets as a fallback. When `CAPACITOR_SERVER_URL` is set to the HTTPS Vercel production origin during `cap sync`, Capacitor configures the Android WebView to load that live site. The app ID (`com.fieldnotes.app`), display name, native project, and plugin registration stay unchanged. Capacitor documents `server.url` as a live-reload setting that is not intended for production, so this remote-content model trusts every production Vercel deployment with the app's WebView context. Existing data stored under the old local WebView origin may require signing in again after installing the first remote-content APK.

Download the Android APK from [Fieldnotes.apk](https://github.com/Kartikpawar143/Fieldnotes-app/raw/refs/heads/main/frontend/public/downloads/Fieldnotes.apk). On Android, open the downloaded file and approve installation if prompted.

```dotenv
VITE_API_BASE_URL=https://fieldnotes-swr1.onrender.com
```

Use the backend's public HTTPS URL. Since the remote WebView origin is the Vercel site, allow that exact HTTPS origin in the Render `CORS_ORIGINS` setting. `https://localhost` is needed only for an Android build that uses bundled local WebView assets. Build and sync the Android project with both production URLs set:

```bash
cd frontend
npm install
npm run cap:sync
npm run cap:android
```

Set `CAPACITOR_SERVER_URL=https://YOUR_VERCEL_PRODUCTION_HOST` before `npm run cap:sync` to put the production URL into the native Android configuration. Leave it unset for local development. The GitHub Actions native-build workflow reads this from the repository Actions variable of the same name.

In Android Studio, run the app on a connected device/emulator or use **Build → Generate Signed Bundle / APK** to prepare a release. The application ID is `com.fieldnotes.app`.

Git pushes can trigger Vercel/Render deployments for services connected to the `main` branch. With the remote WebView setting installed, the Android shell loads the current Vercel site after relaunch; the Render API URL is shared with web. Capacitor does not automatically publish native Android releases when native code or plugin configuration changes.

## Production branch workflow

Use `main` as the production source branch. Configure the Vercel project with this repository, **Root Directory** `frontend`, and **Production Branch** `main`. `frontend/vercel.json` sets the Vite framework, `npm ci`, `npm run build`, `dist`, an `/api/*` reverse proxy to the existing Render API, and the SPA fallback. This proxy lets the frontend use `/api` without a browser CORS dependency. Set these Vercel Production environment variables: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. The Vercel Git integration deploys commits merged or pushed to `main`. Add the final Vercel production origin to the Supabase Auth Site URL and the `/verify-email` and `/reset-password` redirect allowlist.

In Render, set the existing API service's connected branch to `main` and Auto-Deploy to **On Commit**. The root-level `render.yaml` records the backend root, Python build/start commands, dynamic `$PORT`, health endpoint, and required environment keys. Preserve the existing `DATABASE_URL`; set `SUPABASE_URL`, `SUPABASE_JWT_AUDIENCE=authenticated`, and `CORS_ORIGINS` to the exact Vercel production origin (comma-separated with any other required web origins). Only set `SUPABASE_JWT_SECRET` for a legacy HS256 Supabase project. The existing service URL is `https://fieldnotes-swr1.onrender.com`.

The single GitHub Actions workflow `.github/workflows/android-capacitor.yml` builds and smoke-tests a debug APK only when Android/native configuration or Capacitor dependencies change on `main`. Ordinary React/frontend updates deploy through Vercel and load in the installed app on its next page load/restart; they do not build an APK. Backend changes deploy through Render. The native workflow needs repository Actions variables `CAPACITOR_SERVER_URL` (the Vercel production origin), `RENDER_API_BASE_URL` (`https://fieldnotes-swr1.onrender.com`), `SUPABASE_URL`, and `SUPABASE_ANON_KEY`. It validates the live API, CORS for the Vercel origin, production URLs, native sync, and an emulator launch. It uploads a debug APK artifact but does not publish a Play Store release. The first APK configured with `CAPACITOR_SERVER_URL` must be installed once to move an existing bundled-assets installation to the remote site. Native code or plugin changes still require a new APK; no automatic store release is configured.

## Authentication setup

Fieldnotes uses Supabase Auth for email/password accounts and Supabase tables for profile and saved learning data. The frontend routes are `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/verify-email`, and the protected `/account` and `/progress` pages. Learning content stays public: guests browse everything, and an account is only requested when they try to save something.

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

## Theme transition

Theme changes use a WebGL2/GLSL ink-bleed reveal adapted from Codemure's MIT-licensed [ink-bleed-theme-changer](https://github.com/codemure-official/ink-bleed-theme-changer). The engine lives in `frontend/src/lib/theme/ink/`, is driven by the existing `ThemeProvider` and GSAP, and falls back to the existing CSS colour transition when WebGL2 is unavailable or reduced motion is requested. The attribution and MIT license notice are preserved in `frontend/src/lib/theme/ink/LICENSE` and `NOTICE.md`.

Interaction motion follows the shared tokens and principle notes in [docs/design-principles.md](docs/design-principles.md).

## Verify

```bash
cd frontend && npm run build
cd ../backend && source .venv/bin/activate && pytest
```

## Project structure

```text
backend/
  app/
    content/departments.json   # Structured department metadata
    core/auth.py               # Supabase JWT verification dependency
    routes/                    # Health, auth, and learning endpoints
    schemas/                   # Typed API response models
    services/                  # JSON content access
    main.py                    # FastAPI application and CORS
  tests/                       # API, content, and auth tests
  requirements.txt
frontend/
  src/
    components/                # Shared brand, navigation, cards, terminal art
    components/auth/           # Auth shell, form controls, route guards
    lib/api.ts                 # Typed API client (attaches Supabase bearer token)
    lib/auth-context.tsx       # AuthProvider and session/profile state
    lib/supabase.ts            # Supabase client and remember-me storage
    pages/auth/                # Login, sign up, recovery, verification
    types/                     # Frontend data models
    App.tsx
    styles.css                 # Tailwind base and custom design system
  package.json
  vite.config.ts
supabase/
  migrations/                  # User profile table, RLS policies, Auth trigger
docs/
  architecture.md
  api.md
```

## API

- `GET /api/health` — `{ "status": "ok" }`
- `GET /api/auth/me` — verified Supabase identity (requires `Authorization: Bearer ACCESS_TOKEN`)
- `GET /api/departments` — department metadata from `backend/app/content/departments.json`

See [docs/api.md](docs/api.md) and [docs/architecture.md](docs/architecture.md).

## Linux learning content

Linux learning data lives in `backend/app/content/linux/` as separate `topics.json`, `questions.json`, and `commands.json` files. The current question bank contains 66 questions across 11 Linux topics.

Linux endpoints:

- `GET /api/linux/topics`
- `GET /api/linux/questions?topic=networking-dns-ssh&difficulty=advanced`
- `GET /api/linux/questions/{slug}`
- `GET /api/linux/search?q=SELinux&topic=security-selinux-firewalls&difficulty=intermediate`
- `GET /api/linux/commands`
- `GET /api/linux/copilot/exercises` — curated troubleshooting exercises linked to Linux topics and questions.

### Interactive visual learning

Open [`/linux/visual-learning`](http://localhost:3000/linux/visual-learning) from the Linux navigation or overview. The guide includes interactive SVG diagrams for Linux architecture, boot, filesystem hierarchy, process lifecycle, networking, permissions, and monitoring. Select nodes for explanations, related commands, and existing interview questions; each diagram includes a short quiz. Boot and network sequences use Anime.js v4 timelines with play, pause, replay, and reset controls. The network view animates a packet along an SVG motion path. Reduced-motion preferences disable automatic animation and keep the sequence available as manual steps. Anime.js is pinned through the lockfile at v4.5.0; install frontend dependencies with `npm install` as usual.

The floating Linux Copilot is available throughout the app. Its terminal runs an allowlisted set of commands in a browser-side virtual filesystem; it never invokes the host shell or reads host files. `mkdir` and `touch` only modify the in-memory lab, and Reset restores the sample files. Exercise definitions live in `backend/app/content/linux/copilot_exercises.json`.

Topic and difficulty filters can be combined. Difficulty accepts `beginner`, `intermediate`, or `advanced`; topic accepts an ID, slug, or exact topic name. Search query length is 2–100 characters. Invalid values return `422`; an unknown question slug returns `404`.

Run backend tests from `backend/` after activating the virtual environment:

```bash
pytest
```

## AZ-900 certification preparation

Open <http://localhost:3000/azure/az-900> for the independent Fieldnotes AZ-900 course. It contains 20 sections, 40 lessons, original section knowledge checks, and a 100-question original practice bank with configurable timed mock exams. Lessons, bookmarks, quiz history, and course progress are stored in this browser's localStorage; there is no login or database.

The course is not an official Microsoft or Udemy course. Its practice questions are original study material, not actual exam questions. Exam objectives can change, so review the [current Microsoft Learn AZ-900 study guide](https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/az-900) before taking the exam. The course records the objective guide version checked on July 20, 2026.

AZ-900 JSON lives under `backend/app/content/azure/`. The read-only course API is `GET /api/azure/az-900/course`, `GET /api/azure/az-900/sections/{section_id}`, and `GET /api/azure/az-900/questions?section_id=...`. The browser constructs and scores timed practice attempts locally; no Azure subscription or credentials are required.

Run the AZ-900 frontend checks with `cd frontend && npm run test:azure`; run backend content/API checks with `cd backend && pytest tests/test_azure_content.py`.

Open <http://localhost:3000/azure/visual-learning> from Azure Administration for ten interactive Azure diagrams covering cloud models, Azure infrastructure, resource hierarchy, compute, networking, storage, identity, monitoring, governance, and cost. The diagram list is in the Azure sidebar; selection is preserved in the `diagram` query parameter. Diagrams reuse the existing Azure Fundamentals practice bank for knowledge checks and node-level review, and Azure Administration questions for interview practice. Select nodes for explanations, examples, related services, connections, security considerations, and linked administration topics. Resource hierarchy, network flow, identity authorization, and monitoring include animated sequences with previous, next, play, pause, replay, and reset controls; reduced-motion mode advances one step at a time. The read-only content endpoint is `GET /api/azure/administration/visual-learning/diagrams`.

Run visual content and interaction checks with `cd frontend && npm run test:az900-visual` and `cd backend && pytest tests/test_azure_visual_content.py`.

## Fieldnotes homepage

The homepage introduces Fieldnotes as a multi-department platform for technical learning, interview practice, visual learning, and certification study. It links to the completed Linux path, AWS Cloud at `/aws`, Azure Administration at `/azure` with its visual-learning diagrams at `/azure/visual-learning`, and the separate AZ-900 course at `/azure/az-900`.

## Azure administration and interview preparation

Open <http://localhost:3000/azure> for the Azure administration field guide. It contains 14 topics, 84 original interview questions, ten interactive diagrams, searchable question filters, detailed answer pages with related questions, and eight simulated troubleshooting labs. Diagram walkthroughs, component explanations, linked interview practice, and quizzes reuse existing content. Troubleshooting labs track reviewed checks and completion locally; observations are simulated and no commands run against Azure resources. This area is separate from the AZ-900 course. No Azure account, credentials, paid API, or database is required.

Azure administration JSON is stored in `backend/app/content/azure/administration_*.json`. Read-only endpoints are `GET /api/azure/administration/topics`, `GET /api/azure/administration/questions?q=...&topic=...&difficulty=...`, `GET /api/azure/administration/questions/{slug}`, `GET /api/azure/administration/scenarios`, and `GET /api/azure/administration/scenarios/{slug}`. Verify service behavior against official Microsoft documentation. Pricing varies by region and usage, so the content explains cost factors instead of listing fixed prices.

Run the new checks with `cd frontend && npm run test:azure-admin` and `cd backend && pytest tests/test_azure_admin_content.py`.

## AWS Cloud foundation

Open <http://localhost:3000/aws> for 14 AWS Cloud topic guides and 112 original interview questions, with eight questions per topic across beginner, intermediate, and advanced levels. The searchable library at `/aws/questions` combines topic and difficulty filters and supports question detail pages with related questions and official documentation links. Interactive SVG architectures are available at `/aws/visual-learning`, covering global infrastructure, IAM, VPC, compute, storage, DNS, serverless, containers, observability, delivery, recovery, and a three-tier application. Twelve simulated incident labs are available at `/aws/troubleshooting`; inspect mock logs/configuration, choose diagnostic actions, and identify root causes. Lab progress and best scores use browser local storage. AWS JSON content is isolated under `backend/app/content/aws/` and served by read-only APIs. No AWS account, credentials, live resource operations, or paid API is used; cost answers describe pricing factors rather than fixed prices.
