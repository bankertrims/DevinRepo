# Ops Console — a Power Apps replacement prototype

Three working fintech workflows built in parallel with Devin against one shared schema. The apps run without Devin or Power Apps. The recommendation is to replace the existing three one at a time, then fund the next ten **only if** the replacements meet production controls, operator needs and the three-year cost target. Reuse is demonstrated; savings are not yet measured.

## What's inside

| App | Route | What it demos |
|---|---|---|
| KYC review queue | `/kyc` | The deep app: filtered queue, case detail, approve/reject/escalate, reviewer assignment, notes, per-case audit timeline |
| Refunds dashboard | `/refunds` | Thin app: stat cards (volume, pending count, avg processing time), filterable table, approve/deny |
| Feature-flag panel | `/flags` | Thin app: toggles, rollout % editing, visible change history — the audit log as a UI feature |
| Audit log | `/audit` | Every mutation in every app, one table: who/when/what, before → after |
| Later reuse demo: vendors | `/vendors` | Review a vendor, decide and see its history |
| Later reuse demo: assets | `/assets` | Filter inventory, assign a device and trace its ownership change |

[Core three-app snapshot](https://github.com/bankertrims/DevinRepo/tree/fab714ad893c0366636c63a0463ec0e966015241): 94 minutes elapsed from session start including the first end-to-end suite, using parallel sessions. Later demos, security follow-up and pitch preparation are outside that prototype timebox.

## Architecture

```
DevinRepo/
├── docker-compose.yml          # Postgres 16 for local dev
├── apps/
│   └── web/                    # Next.js 14 (app router, TypeScript)
│       └── src/
│           ├── platform/       # <-- the reusable foundation ("the point")
│           │   ├── audit.ts        # auditedMutation(): every write logged who/when/what
│           │   ├── data-table.tsx  # sorting + filtering + search + pagination for any rows
│           │   └── form.ts         # zod-validated server actions with RBAC + audit baked in
│           ├── lib/auth.ts     # Auth.js (NextAuth) + role-based access: admin / reviewer / viewer
│           ├── components/     # shadcn/ui-style components
│           └── app/            # one route group per app: kyc/, refunds/, flags/, audit/
└── packages/
    └── db/                     # Drizzle ORM schema, client, seed script (@repo/db)
```

```
Browser ──▶ Next.js app router ──▶ server actions ──▶ auditedMutation ──▶ Postgres
                 │                        │
            Auth.js RBAC            audit_logs row for every change
```

## Run it

```bash
cp .env.example apps/web/.env.local   # DATABASE_URL + NEXTAUTH_SECRET (required)
# set NEXTAUTH_SECRET (app refuses to start without a strong one):
sed -i.bak "s|^NEXTAUTH_SECRET=.*|NEXTAUTH_SECRET=$(openssl rand -hex 32)|" apps/web/.env.local && rm apps/web/.env.local.bak
docker compose up -d                  # start Postgres
pnpm install
pnpm db:push                          # create schema
pnpm db:seed                          # local only: wipes all tables, then users + ~50 KYC cases + 40 refunds + 8 flags
pnpm dev                              # http://localhost:3000
```

Sign-in is rate limited per email, per client IP and globally (in memory). The client IP comes from `X-Forwarded-For` only when `TRUSTED_PROXY_HOPS` is set to the number of reverse proxies in front of the app that append to it; the default `0` (app exposed directly) ignores the header, because clients can forge it.

`pnpm db:seed` reads `DATABASE_URL` from `apps/web/.env.local` (or the environment). It refuses to run when `NODE_ENV=production`, and when the database host is not `localhost`/`127.0.0.1` unless `ALLOW_DEMO_SEED=1` is set. The whole wipe + insert runs in one transaction.

For a real (non-demo) environment, skip the seed and provision the first admin instead. It prints a random one-time password:

```bash
DATABASE_URL=postgres://... pnpm db:create-admin --email ops@example.com --name "Ops Admin"
```

Demo logins (seeded, local dev only; the sign-in page lists them only outside production builds):

| Email | Password | Role |
|---|---|---|
| admin@demo.dev | admin123 | admin |
| reviewer@demo.dev | reviewer123 | reviewer |
| viewer@demo.dev | viewer123 | viewer |

## End-to-end tests

Playwright suite in `apps/web/e2e` covering auth/RBAC, the KYC workflow, refunds, flags, and the audit trail (assertions run against the database, not just the UI). With the app seeded and running:

```bash
cd apps/web && npx playwright test
```

Tests are serial and mutate seeded state (they approve a refund, resolve a KYC case, toggle a flag). Re-run `pnpm db:seed` to reset.

## Managed capabilities vs. prototype scope

| Power Apps capability | This repo |
|---|---|
| Dataverse (managed data store) | Postgres in Docker; schema as code in `packages/db` |
| Power Fx formulas | TypeScript — server actions, zod validation |
| Connectors and flows | No client integrations or flow engine. Each adapter, retry and reconciliation policy needs an owner. |
| Microsoft Entra ID auth | Local credentials. Production SSO, group mapping and deprovisioning are not implemented. |
| Built-in role-based security | `requireRole("admin", "reviewer")` guards on every mutation |
| Dataverse auditing | `platform/audit.ts` — single `audit_logs` table, every mutation records actor/action/entity/before/after |
| Gallery + form controls | `platform/data-table.tsx` + `platform/form.ts` — generic, reusable, owned |
| Licensing | No Power Apps runtime used by these routes. Actual license reductions depend on the client's renewal and remaining entitlements. |

## Docs

- [docs/key-decisions.md](docs/key-decisions.md) — scope rationale, tradeoffs, honest gaps
- [docs/pitch-notes.md](docs/pitch-notes.md) — Power Apps capability/pricing summary and the Devin thesis
- [docs/loom-script.md](docs/loom-script.md) — 5-minute demo video outline
