# SQLSense — Understand SQL Instantly

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-16-black.svg?logo=nextdotjs)](https://nextjs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248.svg?logo=mongodb)](https://www.mongodb.com/)
[![Cost](https://img.shields.io/badge/Cost-%240-success.svg)](#cost)

SQLSense is a client-side SQL education tool that turns `SELECT` queries into plain-English explanations, clause breakdowns, complexity classifications, optimization tips, and logical query-flow views. User SQL is parsed in the browser and is never executed against a database.

## Problem statement

SQL learners often need to understand unfamiliar queries without creating sample schemas, exposing data, or running potentially unsafe statements. SQLSense provides immediate, structured feedback using a deterministic parser and rule-based explanation engine.

## Features

- Client-side SQL parsing with clean validation errors
- Plain-English query explanations
- Clause-by-clause breakdowns
- Simple, Intermediate, and Advanced complexity classification
- Rule-based optimization guidance
- Logical query-flow visualization
- Email/password, GitHub OAuth, Google OAuth, and passwordless Email OTP sign-in with signed HttpOnly session cookies
- SMTP mailing system (Nodemailer): Welcome email on registration, 6-digit Email OTP verification / password reset / account-deletion codes, and Account Deleted confirmation email
- Account management (`/account`) with profile settings (`fullName`, optional `phoneNumber` display with Email-only OTP notice) and a 2.5-second Long-Press Delete Account flow
- Interactive SQL Practice Arena (`/practice` and `/practice/[id]`) featuring **300 problems** (100 Easy, 100 Intermediate, 100 Hard) across 20 schemas with AST validation and MongoDB/local progress sync
- Per-user saved-query history stored in MongoDB (Mongoose) and scoped to the authenticated user
- Dashboard statistics derived from saved queries
- Interactive visual execution pipeline explaining planner evaluation stages
- Support for CTEs (`WITH`), subqueries, window functions, `DISTINCT`, `JOIN ... USING`, and `LIMIT / OFFSET`
- Cross-platform Progressive Web App (PWA) install support for phone, tablet, and desktop
- Warm-paper editorial workbench with VS Code Dark+ SQL syntax highlighting

## Tech stack

- Next.js 16 App Router, React 19, and TypeScript
- Tailwind CSS v4 and minimal Radix UI / Sonner primitives
- `node-sql-parser` (MySQL + PostgreSQL dialect builds) for AST generation
- Zod for runtime validation
- MongoDB Atlas + Mongoose for user, OTP token, saved-query, and practice-progress persistence
- `jose` + `bcryptjs` + OAuth 2.0 (PKCE) + Nodemailer SMTP for authentication and transactional emails
- Vitest for unit tests
- Vercel for deployment

## Repository structure

```text
.
├── .github/workflows/ci.yml  # GitHub Actions CI (Node 22, lint, test, build)
├── sqlsense-ui/              # Deployable Next.js application
│   ├── eslint.config.mjs     # Flat ESLint configuration (core-web-vitals)
│   ├── next.config.ts        # Security headers, CSP & service worker headers
│   ├── public/logo.png       # Horizontal SQLSense brand logo
│   ├── public/icons/         # Multi-size (192, 512) & maskable PWA icons
│   ├── public/sw.js          # Service worker for offline-safe public shell
│   ├── src/app/              # App Router pages (incl. /practice, /account), manifest.ts & API routes
│   ├── src/components/       # Layout, BrandMark, InstallAppButton, LongPressDeleteButton, SqlCodeEditor, SqlVisualExplainer
│   ├── src/features/         # Auth, 300-question SQL practice curriculum & validator, PWA helpers, SQL engine & history
│   ├── src/lib/              # MongoDB connection, Nodemailer SMTP templates/mailer & auth/OTP/rate-limit helpers
│   ├── src/models/           # Mongoose User, SavedQuery, OtpToken & PracticeProgress schemas
│   └── .env.example          # Environment variable template
├── LICENSE
└── README.md
```

## System architecture

SQLSense separates **zero-trust browser SQL analysis** from **authenticated cloud persistence**, packaged with a lightweight **Progressive Web App (PWA)** shell:

```mermaid
flowchart TB
  subgraph Client["Browser Runtime (Zero DB Execution)"]
    UI["Next.js App Router UI (/ , /examples, /dashboard, /history, /about, /privacy, /terms)"]
    Editor["SqlCodeEditor (VS Code Dark+ Tokens + Esc/Tab Exit)"]
    Visual["SqlVisualExplainer (Ordered Execution Stage Diagrams)"]
    PWA["InstallAppButton + installUtils (beforeinstallprompt & OS Guides)"]
    SW["Service Worker (sw.js — Public Shell & Static Assets Only)"]

    subgraph Engine["Client SQL Analysis Pipeline (src/features/sql/)"]
      Guard["validation.ts (Zod: SELECT-only, 1–5000 chars)"]
      Parse["parser.ts (MySQL Build -> PostgreSQL Fallback)"]
      AST["astUtils.ts (CTEs, Subqueries, Windows, DISTINCT, JOIN/LIMIT AST)"]
      Modules["complexity.ts | explainer.ts | flow.ts | optimizer.ts | visualPipeline.ts"]
      Guard --> Parse --> AST --> Modules
    end

    UI --> Editor --> Engine
    Modules --> Visual
    UI --> PWA --> SW
  end

  subgraph Server["Next.js 16 Server & Security Layer"]
    Headers["next.config.ts (CSP, HSTS, X-Frame-Options, SW Headers)"]
    AuthRoutes["Auth & Account API (/api/auth/*, /api/account)"]
    Mail["Nodemailer SMTP (Welcome, OTP, Delete Mail)"]
    QueryRoutes["Queries & Practice API (/api/queries/*, /api/practice/progress)"]
    Sec["lib/auth/* (rateLimit, session JWT HS256, HMAC-SHA256 OTP, PKCE OAuth)"]
    Headers --> AuthRoutes
    Headers --> QueryRoutes
    AuthRoutes --> Sec
    AuthRoutes --> Mail
    QueryRoutes --> Sec
  end

  subgraph External["Identity & Persistence"]
    OAuth["GitHub & Google OAuth 2.0 (PKCE S256 + Verified Email)"]
    Mongo[("MongoDB Atlas (User, OtpToken, SavedQuery, PracticeProgress)")]
  end

  AuthRoutes <-->|"PKCE + CSRF state"| OAuth
  AuthRoutes <-->|"User lookup / upsert"| Mongo
  QueryRoutes <-->|"Scoped by session.id"| Mongo
  UI <-->|"HttpOnly session cookie + JSON"| AuthRoutes
  UI <-->|"Save / list / delete queries"| QueryRoutes
```

### Architectural layers inside `sqlsense-ui/`

1. **Presentation & Editor Layer (`src/app/`, `src/components/`):**
   - App Router pages (`/`, `/examples`, `/dashboard`, `/history`, `/about`, `/privacy`, `/terms`, `/sign-in`, `/sign-up`) plus an App Router error boundary ([error.tsx](sqlsense-ui/src/app/error.tsx)) that avoids exposing raw error stacks.
   - `SqlCodeEditor` synchronizes a transparent `<textarea>` with a lossless VS Code Dark+ highlighter (`highlightSql.ts`) and uses `Esc` → `Tab` exit handling for keyboard accessibility.
   - `SqlVisualExplainer` maps `buildVisualPipeline(analysis)` into ordered execution stages (`CTE → FROM → JOIN → WHERE → GROUP BY → HAVING → SELECT / WINDOW → DISTINCT → ORDER BY → LIMIT`), keeping **Query profile → Steps** 1:1 with the stage count.
2. **Client-Side SQL Engine (`src/features/sql/`):**
   - Validates input (`sqlQuerySchema`: trimmed, 1–5000 chars, `SELECT`-only) in `validation.ts`, parses with `node-sql-parser/build/mysql` and falls back cleanly to `node-sql-parser/build/postgresql` in `parser.ts` (avoiding unused dialect bundles).
   - `astUtils.ts` walks CTEs, derived tables, nested subqueries, window functions (`OVER (...)`), `DISTINCT`, string/`NULL`/`IN`/`BETWEEN` literals, `JOIN ... USING`, comma-separated joins, `LIMIT ... OFFSET ...`, and `UNION`/recursive CTE coverage warnings before feeding `complexity.ts`, `explainer.ts`, `flow.ts`, `optimizer.ts`, and `visualPipeline.ts`.
3. **PWA & Offline Shell Layer (`public/`, `src/app/manifest.ts`, `src/features/pwa/`):**
   - `manifest.ts` serves `/manifest.webmanifest` with transparent and maskable PNG icons (`192x192`, `512x512`, `apple-icon.png`).
   - `InstallAppButton` tracks `beforeinstallprompt` / `appinstalled` / `display-mode: standalone` via `useSyncExternalStore` and shows platform-specific guidance on Safari/Firefox/non-Chromium browsers via a Portal dialog.
   - `public/sw.js` (`sqlsense-shell-v3`) uses network-first caching for public pages (`/`, `/examples`, `/practice`, `/about`, `/privacy`, `/terms`) and cache-first for static assets, while never caching `/api/*`, `/dashboard`, `/history`, `/account`, `/sign-in`, or `/sign-up`.
4. **API, Security & Auth Layer (`src/app/api/`, `src/lib/auth/`, `next.config.ts`):**
   - `next.config.ts` attaches strict security headers (disabling `'unsafe-eval'` in production CSP) and `Cache-Control: no-cache` + `Service-Worker-Allowed: /` for `/sw.js`.
   - `rateLimit.ts` enforces fixed-window request limits on `POST /api/auth/sign-in`, `POST /api/auth/sign-up`, and `POST /api/queries`.
   - `oauth.ts` performs PKCE (`S256`) + signed CSRF state validation (`crypto.timingSafeEqual`), requires verified emails, and blocks unverified-email pre-hijacking onto password accounts.
   - `origin.ts` checks `x-forwarded-proto` and origin scheme for `Secure` cookies instead of assuming HTTPS whenever `NODE_ENV === "production"`.

## Database architecture & flow

SQLSense uses **MongoDB Atlas** with **Mongoose** (`sqlsense-ui/src/lib/db/mongoose.ts`) for user accounts and saved query history, while keeping all SQL parsing strictly client-side in the browser.

### Connection lifecycle

- `connectToDatabase()` maintains a process-level connection cache on `globalThis.__mongooseCache` (`{ conn, promise }`) with `bufferCommands: false` so Next.js hot reloads and Vercel serverless invocations reuse a single pool.
- Before reusing a cached connection, it verifies `mongoose.connection.readyState === 1` and clears stale references if disconnected so subsequent requests reconnect cleanly.
- `isMongoConfigured()` validates that `MONGODB_URI` is set with a `mongodb://` or `mongodb+srv://` scheme at request time rather than module import time, so static builds succeed without live database credentials. Failed connection promises clear the cache to allow clean retries.

### Collections & schemas

```mermaid
erDiagram
  USER ||--o{ SAVED_QUERY : owns
  USER ||--o| PRACTICE_PROGRESS : tracks

  USER {
    ObjectId _id PK
    string email UK "required, lowercase, max 254"
    string fullName "required, max 100"
    boolean emailVerified "default false (true on OAuth/OTP)"
    string phoneNumber "optional profile contact"
    string passwordHash "optional bcryptjs hash (12 rounds)"
    string githubId UK "optional, sparse unique"
    string googleId UK "optional, sparse unique"
    string avatarUrl "optional"
    Date createdAt
    Date updatedAt
  }

  OTP_TOKEN {
    ObjectId _id PK
    string email "indexed with purpose"
    string purpose "verify_email | sign_in | reset_password | delete_account"
    string codeHash "HMAC-SHA256 using AUTH_SECRET"
    number attempts "max 5 before invalidation"
    Date expiresAt "MongoDB TTL index"
  }

  PRACTICE_PROGRESS {
    ObjectId _id PK
    ObjectId userId UK "ref User"
    array solvedIds "1..300"
  }

  SAVED_QUERY {
    ObjectId _id PK
    ObjectId userId FK "indexed, ref User"
    string queryText "required, max 5000"
    string explanation "required, max 20000"
    string complexity "Simple | Intermediate | Advanced"
    array optimizationTips "default empty list"
    Date createdAt "indexed with userId (-1)"
  }
```

- **`User` (`sqlsense-ui/src/models/User.ts`):** Stores credentials users, verified/unverified email flags, optional phone contact, and OAuth links in one unified collection. `githubId` and `googleId` use sparse unique indexes so email/password accounts don't collide when those fields are unset.
- **`OtpToken` (`sqlsense-ui/src/models/OtpToken.ts`):** Stores single-use HMAC-SHA256 hashed 6-digit email OTP codes with a 5-attempt cap and MongoDB TTL expiration.
- **`PracticeProgress` (`sqlsense-ui/src/models/PracticeProgress.ts`):** Stores solved SQL challenge IDs (`1..300`) keyed by `userId`.
- **`SavedQuery` (`sqlsense-ui/src/models/SavedQuery.ts`):** Stores explained queries per user with a compound index `{ userId: 1, createdAt: -1 }` for descending history/dashboard lookups.

### System & data flow

```mermaid
flowchart LR
  Browser["Browser UI (Workbench / Dashboard / History)"]
  Parser["Client AST Engine (node-sql-parser)"]
  AuthAPI["Next.js Auth API (/api/auth/*)"]
  OAuth["GitHub & Google OAuth 2.0 (PKCE)"]
  QueryAPI["Next.js Queries API (/api/queries/*)"]
  Mongo[("MongoDB Atlas (User & SavedQuery)")]

  Browser -->|"SELECT query"| Parser
  Parser -->|"Explanation, clauses, visual flow"| Browser

  Browser -->|"Sign up / Sign in / Sign out"| AuthAPI
  Browser -->|"OAuth start & callback"| AuthAPI
  AuthAPI <-->|"PKCE + state + verified profile"| OAuth
  AuthAPI <-->|"Read / upsert User"| Mongo
  AuthAPI -->|"HttpOnly JWT (sqlsense_session)"| Browser

  Browser -->|"GET / POST / DELETE + cookie"| QueryAPI
  QueryAPI <-->|"Scoped by session.id"| Mongo
```

1. **SQL Analysis (Browser only):** User SQL entered in the editor (`SqlCodeEditor`) is parsed locally by `analyzeSql` (`node-sql-parser`). No user SQL is ever sent to a database for execution; MongoDB is only touched if a signed-in user clicks **Save**.
2. **Authentication & OAuth (`/api/auth/*`):**
   - **Email & password:** `POST /api/auth/sign-up` and `POST /api/auth/sign-in` validate payloads with Zod, hash/verify passwords with `bcryptjs` against `UserModel`, and issue a 7-day `HS256` JWT (`jose`) in the `HttpOnly`, `SameSite=Lax` cookie `sqlsense_session`.
   - **GitHub & Google OAuth:** `GET /api/auth/oauth/[provider]` stores a signed 10-minute `sqlsense_oauth_state` cookie containing a random CSRF `state` and PKCE `code_verifier` (`S256`). On return to `GET /api/auth/callback/[provider]`, the server verifies `state` via `crypto.timingSafeEqual`, exchanges the authorization code, requires a verified email from GitHub (`/user` + `/user/emails`) or Google (`userinfo`), links/creates the `User` document, sets `sqlsense_session`, and redirects to `/dashboard`.
3. **Saved Query Persistence (`/api/queries` & `/api/queries/[id]`):**
   - Every handler authenticates the `sqlsense_session` cookie via `getRequestSession()` before touching MongoDB (`401` if missing/invalid).
   - `GET /api/queries` returns queries matching `{ userId: session.id }` sorted newest-first, bounded via `.limit()` (default `100`, capped at `200`).
   - `POST /api/queries` applies rate limiting, validates payloads with `savedQuerySchema` (Zod), and writes `{ userId: session.id, ... }` into `SavedQueryModel`.
   - `DELETE /api/queries/[id]` validates the 24-character MongoDB ObjectId (`savedQueryIdSchema`) and runs `findOneAndDelete({ _id, userId: session.id })` so users can only delete their own queries.

## What changed, why & what's new

### SQL engine & visual accuracy comparisons

| Area | Before | After | Why it changed |
|---|---|---|---|
| **CTEs, Window Functions & `DISTINCT`** | Silently dropped `WITH` CTEs, `OVER (...)` windows, subqueries, and `DISTINCT`; often mislabeled queries as `Simple`. | Full AST detection via `astUtils.ts`; classified as `Advanced` with CTE, `SELECT + WINDOW`, and `DISTINCT` visual stages plus `UNION`/recursive CTE notices. | Prevent false-confident explanations on intermediate/advanced queries. |
| **Parser Dialect & Bundle** | Loaded full `node-sql-parser` bundle (all 13 dialects) in MySQL mode only; Example #09 (`as rank`) threw a syntax error. | Imports only `mysql` + `postgresql` builds (`parser.ts`), trying MySQL first and falling back to PostgreSQL. | Fixes reserved-word aliases (`rank`, PG syntax) and trims 11 unused dialect parsers from the bundle. |
| **Literals, `NULL`, Joins & `LIMIT`** | Dropped string literals (`'paid'`), `NULL` checks (`IS NOT NULL`), comma joins (`FROM a, b`), `JOIN USING`, `COUNT(DISTINCT)`, and `LIMIT OFFSET`. | Preserves quoted strings, `NULL`/`IN`/`BETWEEN`, comma joins (`COMMA JOIN`), `USING (...)`, `DISTINCT` aggregates, and `LIMIT / OFFSET`. | Eliminates broken fragments (`o.status =`, `IS NOT .`) and missing tables. |
| **Steps Count & Index Optimizer** | Profile **Steps** didn't match Visual Explainer stages (off by 1); suggested indexing computed CTE/window aliases (`rn`) or raw aliases (`u.id`). | Synced profile **Steps** 1:1 with `buildVisualPipeline(analysis).length`; resolves aliases to base tables and excludes virtual CTE/window columns. | Ensures metrics match the stage diagram and avoids impossible index advice. |

### Platform, security & dependency comparisons

| Area | Before | After | Why it changed |
|---|---|---|---|
| **Framework & Linting** | Next.js `15.5.19` with legacy `.eslintrc.json`, deprecated `next lint`, and Vitest `2.1.9`. | Next.js `16.5.3` (Turbopack), flat `eslint.config.mjs` (React 19 strict rules fixed across pages), Vitest `5.1.2`, and CI aligned to Node `22`. | Removes Next 15 critical/high advisories, adopts React 19 hook rules cleanly, and keeps CI green. |
| **Dependencies & Audit** | 51 unused UI template files + unused libs (`framer-motion`, `recharts`, `nanoid`, `next-themes`, etc.) + pinned old `postcss`/`nanoid` overrides (`82` audit issues; `29` prod). | Pruned dead files/packages, removed `test-output.css`, duplicate `postcss.config.cjs`, and `patches/`; updated lockfile (`0` critical / `0` high prod advisories, `1` moderate `semver`). | Shrinks install/attack surface and cleans template leftovers. |
| **Auth & Cookie Security** | OAuth auto-linked verified emails onto unverified password accounts; `isSecureRequest` relied on `NODE_ENV`; no API rate limits; `'unsafe-eval'` always in CSP. | Blocks auto-linking onto password accounts (`password_account_exists`), checks HTTPS via `x-forwarded-proto`/origin, rate-limits auth & saves, removes prod `'unsafe-eval'`, and adds `readyState === 1` check. | Prevents pre-hijacking, brute-force bursts, and broken local `next start` cookies. |
| **Error, Privacy & Accessibility** | Unchecked `ErrorBoundary` leaked stacks; `NaN` dates on invalid strings; plain-text Terms/Privacy; `Tab` trapped keyboard focus in SQL editor. | App Router `error.tsx` without stack leaks, `/privacy` & `/terms` pages + sign-in recovery guidance, `NaN` date guards, and `Esc` → `Tab` exit in `SqlCodeEditor`. | Protects users' privacy expectations, removes broken UI states, and fixes keyboard navigation. |

### What's new

- **Cross-platform PWA Installability:** Added [manifest.ts](sqlsense-ui/src/app/manifest.ts), offline-safe service worker [sw.js](sqlsense-ui/public/sw.js), `192`/`512`/maskable/`apple-icon` PNG assets, and [InstallAppButton.tsx](sqlsense-ui/src/components/InstallAppButton.tsx) + [installUtils.ts](sqlsense-ui/src/features/pwa/installUtils.ts) supporting native Chromium install prompts (`beforeinstallprompt`) as well as iPhone/iPad Safari, macOS Safari, and Firefox install guides.
- **Custom Brand Identity Assets:** Replaced the prior ~4 MB placeholder assets with a transparent cropped wordmark ([logo.png](sqlsense-ui/public/logo.png), ~126 KB), rounded dark app icon ([icon.png](sqlsense-ui/src/app/icon.png), ~250 KB), and updated vector [BrandMark.tsx](sqlsense-ui/src/components/BrandMark.tsx).
- **Account Management, SMTP Mailing & Email OTP:** Added Nodemailer SMTP templates/delivery ([mailer.ts](sqlsense-ui/src/lib/mail/mailer.ts)), HMAC-SHA256 6-digit email OTP flows ([otp.ts](sqlsense-ui/src/lib/auth/otp.ts)) for email verification, passwordless OTP sign-in, password reset, and account deletion confirmation, plus `/account` featuring a 2.5-second Long-Press Delete Account control ([LongPressDeleteButton.tsx](sqlsense-ui/src/components/LongPressDeleteButton.tsx)).
- **300-Question SQL Practice Arena:** Added `/practice` and `/practice/[id]` with **100 Easy, 100 Intermediate, and 100 Hard** challenges across 20 schemas, AST structural solution grading ([validator.ts](sqlsense-ui/src/features/practice/validator.ts)), visual stage explainers, and MongoDB/local progress sync (`/api/practice/progress`).
- **Expanded Verification Coverage:** Automated Vitest tests validate all 9 shipped SQL examples ([examples.ts](sqlsense-ui/src/features/sql/examples.ts)), all 300 SQL practice questions + negative AST cases ([practice.test.ts](sqlsense-ui/src/features/practice/practice.test.ts)), transactional email builders & HTML escaping ([mailer.test.ts](sqlsense-ui/src/lib/mail/mailer.test.ts)), SQL/OS/DoS injection guards, visual pipeline ordering, rate limits, CSRF/body limits, cookie security flags, and PWA device detection.

## Local setup

Prerequisites: Node.js 22+, pnpm 10+, Git, and a free MongoDB Atlas cluster.

```bash
git clone <repository-url>
cd SQLSense-UNDERSTAND-SQL-INSTANTLY/sqlsense-ui
pnpm install
Copy-Item .env.example .env.local
pnpm run dev
```

On macOS/Linux, use `cp .env.example .env.local`. Open
`http://localhost:3000`.

Run verification:

```bash
pnpm run lint
pnpm run test
pnpm run build
```

## MongoDB Atlas & OAuth setup

1. Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/atlas), create a database user, allow network access, and copy the connection string (`MONGODB_URI`).
2. Generate a random 32+ character `AUTH_SECRET`.
3. For **GitHub OAuth**, create an OAuth App at GitHub **Settings → Developer settings → OAuth Apps** with Authorization callback URL:
   - Local: `http://localhost:3000/api/auth/callback/github`
   - Production: `https://<your-domain>/api/auth/callback/github`
4. For **Google OAuth**, create an OAuth 2.0 Web Client ID in Google Cloud Console with Authorized redirect URIs:
   - Local: `http://localhost:3000/api/auth/callback/google`
   - Production: `https://<your-domain>/api/auth/callback/google`

## Environment variables

Create `sqlsense-ui/.env.local`:

```env
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/sqlsense?retryWrites=true&w=majority
AUTH_SECRET=replace-with-a-long-random-secret
GITHUB_CLIENT_ID=your-github-client-id
GITHUB_CLIENT_SECRET=your-github-client-secret
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
# Optional Gmail / Nodemailer SMTP settings (needed for welcome, OTP, and delete confirmation emails)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=your-gmail-address@gmail.com
SMTP_PASS=your-16-char-gmail-app-password
EMAIL_FROM=SQLSense <your-gmail-address@gmail.com>
```

> **Note:** For Gmail SMTP, use a Google Account 16-character App Password (with 2-Step Verification enabled) rather than your regular account password. SMS OTP delivery requires no provider key because phone OTP is disabled—OTP delivery runs strictly over email.

`.env.local` is ignored by Git. Never commit real credentials.

## Vercel deployment

Import the GitHub repository into Vercel and configure:

| Setting | Value |
|---|---|
| Framework | Next.js |
| Root Directory | `sqlsense-ui` |
| Install Command | `pnpm install` |
| Build Command | `pnpm run build` |
| Output Directory | Next.js default |

Add all environment variables (`MONGODB_URI`, `AUTH_SECRET`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`) to Production, Preview, and Development. Add your Vercel callback URLs to your GitHub OAuth App and Google Cloud OAuth Client.

## Security model

- **SQL injection defense:** SQL input is limited to 5,000 characters, blocks null bytes (`\u0000`) and stacked multi-statements, accepts only `ast.type === "select"`, parses strictly in the browser via `node-sql-parser` (never executed against any database), and renders via escaped React text (zero `dangerouslySetInnerHTML` or `eval`).
- **NoSQL injection defense:** Mongoose runs with `sanitizeFilter: true` and `strictQuery: true`, and every auth/query payload and MongoDB ObjectId is validated with strict Zod schemas.
- **OS & command injection defense:** Zero shell/process primitives (`child_process`, `exec`, `spawn`) exist anywhere in the codebase; API handlers reject oversized JSON streams and enforce `Content-Type: application/json`.
- **DoS & DDoS protection:** Client SQL parsing caps parenthesis nesting and AST recursion at `32` levels; API routes enforce byte-size limits (`16 KB` auth, `48 KB` queries) and fixed-window rate limits across auth, OAuth, session, and saved-query endpoints; Vercel Edge Firewall (`waf_vJcMi7qgZlGE`) applies edge rate limiting on `/api/auth/*` (`20/60s` per IP) and `/api/queries*` (`60/60s` per IP) while blocking scanner paths (`/.env`, `/.git`, `/wp-admin`, `/wp-login`, `/phpmyadmin`).
- **CSRF, headers & cache isolation:** State-changing routes verify same-origin headers (`Origin`, `Referer`, `Sec-Fetch-Site`), `/api/*` responds with `Cache-Control: private, no-store`, sessions use signed `HttpOnly` JWT cookies (`HS256`), passwords use `bcryptjs`, OAuth 2.0 uses PKCE (`S256`) + verified emails + pre-hijacking blocks, and database queries are strictly scoped to `session.id`.

## Digital Heroes requirement

Every standard application page uses the shared footer containing:

- Prosun Banerjee
- prosunbanerjee8@gmail.com

## Cost

**$0** using the free tiers of Vercel and MongoDB Atlas plus open-source libraries.

## Author

**Prosun Banerjee**
[prosunbanerjee8@gmail.com](mailto:prosunbanerjee8@gmail.com)

## License

Licensed under the [MIT License](LICENSE).
