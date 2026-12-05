# SafePath Ethiopia

**Find help without knowing where to look.**

SafePath Ethiopia connects women and girls in Ethiopia with organizations providing legal assistance, healthcare, counseling, protection, emergency support, awareness programs and more. Built for the **BRUH-ENAT Hackathon**.

> Visitors discover organizations · organizations register and get verified · organizations publish posts, announcements, events and awareness articles · users share moderated opinions · AI helps understand published information · emergency numbers and nearby police stations are one tap away.

---

## One unified project

The frontend and the backend live in **one root project folder** with **one `package.json`**, **one dependency installation**, **one environment configuration** and **one deployment workflow**. There is no separate client project, no separate server project, no separate Express deployment.

| Layer | Technology |
| --- | --- |
| Frontend | React 19 · Vite · TypeScript · React Router · TanStack Query · React Hook Form · Zod · Framer Motion |
| Backend | Vercel Serverless Functions (the `api/` folder) · TypeScript · Zod validation · JWT auth (`jose`) |
| Database | Neon PostgreSQL · Drizzle ORM · Neon serverless driver |
| Files | Vercel Blob in production, local filesystem in development (metadata in PostgreSQL) |
| Deployment | Vercel (web + API together) · Neon (database) |
| Android | Capacitor (same root project, `dist/` build as web assets) |

```
safepath-ethiopia/
├── api/                    # Backend serverless functions (NOT a separate project)
│   ├── auth/               #   register, login, logout, me, verify-email
│   ├── organizations/      #   directory, [slug], mine
│   ├── posts/ announcements/ events/ awareness/   # organization content
│   ├── reviews/            #   opinions, responses, reports
│   ├── search/             #   global search + suggestions
│   ├── emergency/          #   contacts, police discovery, geocoding
│   ├── ai/                 #   organization-specific AI assistant
│   ├── admin/              #   verification, moderation, reports, emergency data
│   └── uploads/            #   secure upload + controlled download
├── src/                    # React application (components, pages, layouts, …)
├── shared/                 # Shared between api/ and src/ — zod schemas, types,
│   ├── db/                 # Drizzle schema + server-only DB client
│   └── server/             # auth, http helpers, rate limiting, storage, AI, presenters
├── drizzle/migrations/     # Generated SQL migrations
├── public/icons/           # Original SafePath icon artwork
├── scripts/                # dev runner, migrate, seed
├── capacitor.config.ts     # Android packaging (appId com.safepath.ethiopia)
├── vercel.json             # SPA routing — functions win, everything else → index.html
├── vite.config.ts          # Dev proxy: /api → local function runner on :8787
├── drizzle.config.ts       # drizzle-kit configuration
└── .env.example            # Placeholder environment configuration
```

---

## Quick start (local development)

```bash
npm install
npm run dev
```

That's it. One command starts the **entire stack**:

1. If `DATABASE_URL` is not set (or is not a `postgres://` URL), a **real embedded PostgreSQL** is started automatically (data stored under `./data/` — real PostgreSQL, not a mock). The project's `.env` in this workspace already points `DATABASE_URL` / `DATABASE_URL_POOLED` at the connected Neon database, so the stack talks to Neon out of the box; values in `.env` override anything inherited from the shell.
2. Drizzle migrations are applied.
3. Clearly-labeled **demonstration data** is seeded (every demo organization is marked "(Demo)" and "[Demonstration data]"). Seeding skips automatically when the database already has data.
4. The API functions from `api/` run on `127.0.0.1:8787` through a local runner (the same files deploy to Vercel unchanged).
5. The React app runs on **http://localhost:3000** with `/api/*` proxied to the function runner. Vite starts only after the API reports healthy (`scripts/wait-api.mjs`), so a cold boot never produces proxy errors.

### All commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Full stack: embedded PostgreSQL + migrations + seed + API + Vite |
| `npm run build` | Type-check (`tsc --noEmit`) + production build to `dist/` |
| `npm run preview` | Preview the production build on port 3000 |
| `npm run typecheck` | TypeScript check only |
| `npm run db:generate` | Generate Drizzle migrations from `shared/db/schema.ts` |
| `npm run db:migrate` | Apply migrations to `DATABASE_URL` (embedded DB if unset) |
| `npm run db:seed` | Seed demonstration data (skips when data exists; `FORCE_SEED=1` to reseed) |
| `npm run db:reset` | Drop all tables/enums in `DATABASE_URL` and clear the migration journal (for rebuilding a dev database from scratch — never use on production data) |
| `npm run db:studio` | Open Drizzle Studio |

### Demonstration accounts (local seed)

| Role | Email | Password |
| --- | --- | --- |
| Administrator | `admin@safepath.et` | value of `ADMIN_PASSWORD` (default `ChangeMe!2026`) |
| Org (verified, legal) | `selam.legal@safepath-demo.et` | `Demo2024!` |
| Org (verified, healthcare) | `rahel.health@safepath-demo.et` | `Demo2024!` |
| Org (verified, counseling) | `tsehai.care@safepath-demo.et` | `Demo2024!` |
| Org (verified, shelter) | `ebirr.shelter@safepath-demo.et` | `Demo2024!` |
| Org (verified, education) | `selamta.edu@safepath-demo.et` | `Demo2024!` |

---

## Environment variables

Copy `.env.example` to `.env` and fill in real values. **Never commit `.env` to git. Never hardcode credentials.**

```bash
# Neon PostgreSQL — direct connection (used for migrations)
DATABASE_URL=postgresql://user:password@ep-xxx.eu-central-1.aws.neon.tech/safepath?sslmode=require

# Neon pooled connection (recommended for the running app; falls back to DATABASE_URL)
DATABASE_URL_POOLED=

# Long random secret — generate with: openssl rand -hex 32
JWT_SECRET=…

# Optional AI provider (OpenAI-compatible). The app works fully without it.
AI_API_KEY=
AI_BASE_URL=https://api.openai.com/v1     # optional
AI_MODEL=gpt-4o-mini                      # optional

# Initial administrator (created by the seed script)
ADMIN_EMAIL=admin@safepath.et
ADMIN_PASSWORD=ChangeMe!2026

# CORS origins (the Capacitor Android app uses https://localhost)
ALLOWED_ORIGINS=https://localhost,capacitor://localhost

# Frontend API base — empty for web (same origin /api). Set for Android builds.
# VITE_API_BASE_URL=https://your-deployment.vercel.app/api
```

On Vercel, set these in **Project → Settings → Environment Variables** (never in the frontend bundle). Database credentials are only read by `api/` and `shared/db` — they are never exposed to React or the browser.

---

## Deploying to Vercel + Neon (one project)

1. **Create the Neon database** at [neon.tech](https://neon.tech) → copy the **direct** connection string and the **pooled** one.
2. Rotate credentials before going live (the spec requires a freshly rotated Neon password).
3. **Push the project to GitHub** (`.env` is git-ignored) and import it in Vercel — or run `npx vercel` from the project root.
4. Vercel auto-detects the Vite frontend (`npm run build` → `dist/`) **and** the serverless functions in `api/`. No separate backend deployment.
5. Set the environment variables from the table above in the Vercel project.
6. Apply migrations against Neon once:
   ```bash
   DATABASE_URL="<neon direct url>" npm run db:migrate
   DATABASE_URL="<neon direct url>" npm run db:seed   # optional demo data
   ```
7. Connect a Vercel **Blob store** (Project → Storage) for production file uploads — `BLOB_READ_WRITE_TOKEN` is injected automatically. Private license documents are always served through the authenticated `/api/uploads/[id]` endpoint, never through public URLs.
8. Verify the routing: public pages load, `/api/*` hits the functions, React Router navigation works, and refreshing deep links (e.g. `/organizations/selam-…`) does not 404. `vercel.json` rewrites everything except the filesystem (functions + static files) to `index.html`.

---

## Android packaging (Capacitor, same root project)

The Android app uses the **same Vite production build** (`dist/`) and talks to the **deployed Vercel API over HTTPS**. Database credentials never enter the app, and the app never connects to Neon directly.

```bash
# 1. Install Capacitor (already in package.json)
npm install @capacitor/core @capacitor/cli @capacitor/android

# 2. Initialize (capacitor.config.ts is already provided)
npx cap init "SafePath Ethiopia" com.safepath.ethiopia --web-dir=dist

# 3. Add Android
npx cap add android

# 4. Build the web app with the deployed API base URL
VITE_API_BASE_URL=https://your-deployment.vercel.app/api npm run build

# 5. Sync the build into the Android project
npx cap sync android

# 6. Open Android Studio
npx cap open android
```

In Android Studio:

- **Run on an emulator**: select the device → Run ▶.
- **Test on a physical phone**: enable USB debugging, connect, select the device → Run ▶.
- **Custom launcher icon & splash**: put your master artwork at `resources/icon.png` (1024×1024) and `resources/splash.png` (2732×2732), then:
  ```bash
  npm install -D @capacitor/assets
  npx capacitor generate-assets   # generates adaptive icons + splash for Android
  ```
  Original SafePath master artwork is provided in `public/icons/` (`safepath-icon.svg`, `safepath-splash.svg`, `safepath-mark.svg`).
- **Signed APK**: `Build → Generate Signed Bundle / APK → APK → Create new keystore (or select existing) → Release → Finish`. The signed APK is written to `android/app/build/outputs/apk/release/`.
- **Android App Bundle** (Play Store): same dialog, choose **Android App Bundle** instead of APK.
- Add the deployed domain to the CORS allow-list (`ALLOWED_ORIGINS` must include `https://localhost`, the default Capacitor origin).

---

## Architecture notes

- **Real backend, real database.** Every API endpoint validates input with shared Zod schemas, enforces authentication/authorization (organization users can only manage their own content; only administrators can verify), applies rate limiting, and talks to PostgreSQL through Drizzle.
- **Schema.** 22 tables: organizations, organization_users, organization_licenses, categories, services, locations, operating_hours, verification_records, posts, announcements, events, event_media, awareness_articles, reviews, review_responses, user_reports, administrators, user_accounts (reserved for future visitor accounts), moderation_records, emergency_contacts (+ uploads).
- **Verification flow.** Registration (5 steps, license upload) → `pending` → admin review → `verified` / `rejected` / `under_review` / `needs_reverification`. A Verified badge is never granted automatically.
- **Privacy.** No account required to browse/search/read. Search history is stored **locally on the device only** (view/remove/clear). Anonymous review display still passes moderation. License documents are private — access goes through authenticated endpoints only.
- **Reviews.** Guest submissions are allowed, land as `pending`, and are published by moderators. Organizations can respond and report abuse, but cannot delete legitimate negative reviews.
- **Emergency data.** Numbers are seeded from authoritative sources (Wikipedia emergency-numbers index, the French Embassy in Ethiopia, UNFPA Ethiopia for the EWLA 7711 GBV hotline, UN Women Ethiopia for 6388/8044, ECFA/Child Helpline International for 116) with `sourceUrl` and `lastCheckedAt`. Administrators re-verify via the admin dashboard. Police station discovery uses OpenStreetMap (Overpass API) through a server-side proxy with graceful degradation when the directory is unreachable — the UI always says the data is community-sourced, not official.
- **AI assistant.** Retrieval-augmented over published platform content only, links to sources, refuses to invent services or emergency numbers, and clearly reports when `AI_API_KEY` is not configured (the rest of the app keeps working). In a development sandbox that has the optional Z-AI gateway SDK installed, the assistant uses it automatically (installed via `npm i z-ai-web-dev-sdk --no-save`; it is intentionally not a production dependency — on Vercel the OpenAI-compatible provider from `AI_API_KEY` is used, or the honest "not configured" notice is shown).
- **Uploads.** 3 MB limit (below the Vercel 4.5 MB serverless body cap), MIME whitelist, private documents proxied with authorization. Event videos belong in a video hosting provider — only recording links/metadata are stored.
- **Email verification.** Without a mail provider configured, the registration response returns the verification link (demo mode, clearly labeled). Wire Resend/SES/SMTP to email it in production — see `api/auth/register.ts`.

## Production hardening checklist

- Rotate all credentials (Neon, JWT secret, admin password) and store them in Vercel's encrypted environment variables.
- Add a CAPTCHA/bot check (e.g. Turnstile) on registration and review submission — the call sites are marked with rate limiting today.
- Replace the in-memory rate limiter with a shared store (e.g. Upstash Redis) for strict global limits across serverless instances.
- Configure an email provider for organization email verification.
- Set up Neon branching for staging/production databases.

---

SafePath Ethiopia — BRUH-ENAT Hackathon project. Demonstration data is clearly labeled; no real organizations, phone numbers (except source-verified emergency numbers) or documents are fabricated.
