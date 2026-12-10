# CivicProof Backend API

Node.js + Express (ES modules) REST API with Prisma ORM and PostgreSQL.
Wallet-based (signature) authentication, Zod validation, Helmet/CORS/rate
limiting, Cloudinary uploads, viem-based QDay Aevum blockchain verification
and event synchronisation.

**Hard rule:** the backend never moves money and never trusts the browser.
Contributions/verifications/disputes are recorded only after the backend
verifies the corresponding on-chain transaction (receipt + escrow event), and
duplicate transaction hashes are rejected. Until
`CIVICPROOF_CONTRACT_ADDRESS` is configured, chain-verification endpoints
answer `503 CHAIN_NOT_CONFIGURED` and event sync is skipped — nothing is
faked.

## Quick start (local PostgreSQL via embedded binaries)

No system PostgreSQL install needed. `embedded-postgres` runs real
PostgreSQL binaries in user space.

```bash
cd server
cp .env.example .env        # defaults point at localhost:5433 (embedded PG)
npm install
npm run db:dev:start        # terminal 1: PostgreSQL on :5433 (Ctrl+C stops)
npm run db:migrate          # terminal 2: prisma migrate deploy
npm run db:seed             # clearly-labelled DEMO users/projects (no fake money)
npm run dev                 # API on http://localhost:4000
curl http://localhost:4000/api/health
```

Without `npm run db:dev:start` you can point `DATABASE_URL` at any
PostgreSQL (e.g. a Neon connection string) and skip it.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | API with watch-reload on :4000 |
| `npm start` | API (production) |
| `npm run db:dev:start` | Local embedded PostgreSQL (:5433) |
| `npm run db:migrate` | `prisma migrate deploy` (applies committed migrations) |
| `npm run db:migrate:dev` | `prisma migrate dev` (create new migrations) |
| `npm run db:seed` | Seed labelled demo data |
| `npm run sync:events` | Run one blockchain event-sync batch |
| `npm test` | Backend test suite (boots its own test PostgreSQL) |

Tests use a scratch embedded PostgreSQL unless `TEST_DATABASE_URL` is set.

## Environment

See `.env.example`. Required in production: `DATABASE_URL`,
`SESSION_SECRET` (long random), `FRONTEND_URL`. Optional but recommended:
`CLOUDINARY_*` (uploads return `503 STORAGE_NOT_CONFIGURED` without them),
`CIVICPROOF_CONTRACT_ADDRESS` (enables chain verification + event sync),
`CORS_ORIGINS` (extra comma-separated frontend origins).

## Authentication flow

1. `GET /api/auth/nonce?wallet=0x…` → server stores a single-use,
   10-minute nonce and returns the exact message to sign.
2. Wallet signs (`personal_sign`); frontend sends
   `POST /api/auth/verify { walletAddress, message, signature }`.
3. Server verifies with viem `verifyMessage`, invalidates the nonce
   (single-use), upserts the user, and sets an HTTP-only session cookie
   (`civicproof_session`, JWT). `POST /api/auth/logout` clears it;
   `GET /api/auth/me` / `GET /api/users/me` return the current user.

Passwords, private keys and seed phrases are never requested or stored.

## Key endpoints

- Projects: `POST/GET /api/projects` (search/filter/pagination/sort),
  `GET/PATCH/DELETE /api/projects/:id` (delete archives when financial
  history exists), `GET /api/projects/featured|my-projects`,
  `GET /api/projects/:id/activity|contributions|verifiers|verifications|verification-status`,
  `POST /api/projects/:id/verifiers|evidence|disputes|images`.
- Contributions: `POST /api/contributions/verify` (chain-verified),
  `GET /api/contributions/my-contributions|project/:projectId`.
- Verification: `GET /api/verifications/pending|my-verifications`,
  `POST /api/verifications/record`.
- Disputes: `GET /api/disputes|my-disputes|:id`, `PATCH /api/disputes/:id`
  (resolver-only; mirrors chain outcome only when chain-verified).
- `GET /api/transactions`, `GET /api/transactions/:hash`.
- `GET /api/notifications`, `PATCH /api/notifications/:id/read|read-all`.
- `GET /api/dashboard/overview`, `GET/PATCH /api/users/me`,
  `GET /api/users/me/activity`, `GET /api/users/:walletAddress`.
- `POST /api/uploads` (Cloudinary), `GET /api/health`.

Amounts are stored as integer tUSD8 base units (`Decimal(65,0)`); the API
accepts human decimal strings and converts with viem `parseUnits`. No
JavaScript floats touch money.

## Blockchain event sync

`src/services/blockchainSync.service.js` polls escrow events
(`ProjectCreated`, `ContributionReceived`, `VerifierVoted`, …) in batches,
de-duplicates per log (`ProcessedEvent` unique on tx hash + log index),
applies project/contribution/verification/dispute/payment/refund effects in
transactions, and advances a DB cursor (`SyncState`) only after each batch
commits — safe across restarts and RPC outages.

## Production deployment (Render + Neon)

1. Create a PostgreSQL database on [Neon](https://neon.tech); copy its
   connection string.
2. In Render, create a Web Service from this repo with
   `render.yaml` at the root (Blueprint), or manually: root dir `server`,
   build `npm install`, start `npx prisma migrate deploy && npm start`.
3. Set env: `DATABASE_URL` (Neon string), `SESSION_SECRET` (generated),
   `FRONTEND_URL`/`CORS_ORIGINS` to your frontend origin,
   `CLOUDINARY_*` if uploads are needed, and
   `CIVICPROOF_CONTRACT_ADDRESS` once the escrow is deployed.
4. Health check: `GET /api/health` → `{ database: "up", chainId: 44005 }`.
5. Frontend: rebuild with `VITE_API_URL=https://<your-render-service>.onrender.com`
   (public value only — never secrets in `VITE_*`).

## Frontend integration

The React app activates this API only when `VITE_API_URL` is set at build
time: wallet connect also signs in (nonce → signature → HTTP-only cookie),
the wizard persists drafts/publications to PostgreSQL, contributions are
sent for chain verification after their on-chain confirmation, Discover
lists database projects, project pages render saved backend records, and
notifications become live. Without `VITE_API_URL` the app behaves exactly
as the frontend+contract-only build (the public GitHub Pages demo).
