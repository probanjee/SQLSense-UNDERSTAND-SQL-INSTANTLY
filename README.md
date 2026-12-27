# SQLSense — Understand SQL Instantly

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-15-black.svg?logo=nextdotjs)](https://nextjs.org/)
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
- Email/password, GitHub OAuth, and Google OAuth authentication with signed HttpOnly session cookies
- Per-user saved-query history stored in MongoDB (Mongoose) and scoped to the authenticated user
- Dashboard statistics derived from saved queries
- Interactive visual execution pipeline explaining planner evaluation stages
- Support for CTEs (`WITH`), subqueries, window functions, `DISTINCT`, `JOIN ... USING`, and `LIMIT / OFFSET`
- Warm-paper editorial workbench with VS Code Dark+ SQL syntax highlighting

## Tech stack

- Next.js 16 App Router, React 19, and TypeScript
- Tailwind CSS v4 and minimal Radix UI / Sonner primitives
- `node-sql-parser` (MySQL + PostgreSQL dialect builds) for AST generation
- Zod for runtime validation
- MongoDB Atlas + Mongoose for user and saved-query persistence
- `jose` + `bcryptjs` + OAuth 2.0 (PKCE) for authentication
- Vitest for unit tests
- Vercel for deployment

## Repository structure

```text
.
├── sqlsense-ui/          # Deployable Next.js application
│   ├── eslint.config.mjs # Flat ESLint configuration
│   ├── next.config.ts    # Security headers & build config
│   ├── public/logo.png   # Horizontal SQLSense brand logo
│   ├── src/app/          # App Router pages (workbench, examples, dashboard, history, privacy, terms) & API routes
│   ├── src/components/   # Shared Layout, BrandMark, SqlCodeEditor, and SqlVisualExplainer
│   ├── src/features/     # Auth, SQL analysis engine, and history logic
│   ├── src/lib/          # MongoDB connection & auth/rate-limit helpers
│   ├── src/models/       # Mongoose User and SavedQuery schemas
│   └── .env.example      # Environment variable template
├── LICENSE
└── README.md
```

## Database architecture & flow

SQLSense uses **MongoDB Atlas** with **Mongoose** (`sqlsense-ui/src/lib/db/mongoose.ts`) for user accounts and saved query history, while keeping all SQL parsing strictly client-side in the browser.

### Connection lifecycle

- `connectToDatabase()` maintains a process-level connection cache on `globalThis.__mongooseCache` (`{ conn, promise }`) with `bufferCommands: false` so Next.js hot reloads and Vercel serverless invocations reuse a single pool.
- `isMongoConfigured()` validates that `MONGODB_URI` is set with a `mongodb://` or `mongodb+srv://` scheme at request time rather than module import time, so static builds succeed without live database credentials. Failed connection promises clear the cache to allow clean retries.

### Collections & schemas

```mermaid
erDiagram
  USER ||--o{ SAVED_QUERY : owns

  USER {
    ObjectId _id PK
    string email UK "required, lowercase, max 254"
    string fullName "required, max 100"
    string passwordHash "optional bcryptjs hash (12 rounds)"
    string githubId UK "optional, sparse unique"
    string googleId UK "optional, sparse unique"
    string avatarUrl "optional"
    Date createdAt
    Date updatedAt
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

- **`User` (`sqlsense-ui/src/models/User.ts`):** Stores credentials users and OAuth users in one unified collection. `githubId` and `googleId` use sparse unique indexes so email/password accounts don't collide when those fields are unset.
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
   - `GET /api/queries` returns queries matching `{ userId: session.id }` sorted newest-first for `/dashboard` and `/history`.
   - `POST /api/queries` validates payloads with `savedQuerySchema` (Zod) and writes `{ userId: session.id, ... }` into `SavedQueryModel`.
   - `DELETE /api/queries/[id]` validates the 24-character MongoDB ObjectId (`savedQueryIdSchema`) and runs `findOneAndDelete({ _id, userId: session.id })` so users can only delete their own queries.

## Local setup

Prerequisites: Node.js 20+, pnpm 10+, Git, and a free MongoDB Atlas cluster.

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
```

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

- SQL input is limited to 5,000 characters and parsed only in the browser.
- Only `SELECT` statements are accepted by the explanation engine.
- User SQL is rendered as escaped React text and is never executed.
- Saved-query payloads and ObjectIds are validated with Zod.
- Passwords are hashed with `bcryptjs` and sessions use signed `HttpOnly` JWT cookies.
- OAuth 2.0 flows use signed CSRF `state` cookies and PKCE (`S256`), require verified provider emails, and block pre-hijacking onto unverified email/password accounts.
- Authentication and query persistence routes apply request rate limiting and bounded history queries (`GET /api/queries` defaults to 100 items, max 200).
- Database queries are strictly scoped to the authenticated `session.id`.
- Database/provider details are not exposed in public error messages.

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
