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
- Responsive Neo-Brutalist interface

## Tech stack

- Next.js 15 App Router, React 19, and TypeScript
- Tailwind CSS v4 and shadcn/ui primitives
- `node-sql-parser` for AST generation
- Zod for runtime validation
- MongoDB Atlas + Mongoose for user and saved-query persistence
- `jose` + `bcryptjs` + OAuth 2.0 (PKCE) for authentication
- Vitest for unit tests
- Vercel for deployment

## Screenshots

> Add production screenshots here before the final public submission.

- Homepage and SQL explanation
- Authentication pages
- Dashboard
- Saved-query history

## Repository structure

```text
.
├── sqlsense-ui/          # Deployable Next.js application
│   ├── src/app/          # App Router pages & API routes
│   ├── src/features/     # Auth, SQL analysis, and history logic
│   ├── src/lib/          # MongoDB connection & auth/session helpers
│   ├── src/models/       # Mongoose User and SavedQuery schemas
│   └── .env.example      # Environment variable template
├── LICENSE
└── README.md
```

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
- OAuth 2.0 flows use signed CSRF `state` cookies and PKCE (`S256`) and require verified provider emails.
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
