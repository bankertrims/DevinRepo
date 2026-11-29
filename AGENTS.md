# AGENTS.md — instructions for AI coding agents (Devin / SWE) working in this repo

This file is the operating contract for any agent session in this repository. Read it fully before making changes. It exists so that generated changes stay consistent, safe, and reviewable.

## What this repo is

Ops Console — a prototype proving a 60-engineer team can replace Microsoft Power Apps with owned, generated code. pnpm-workspaces monorepo:

- `apps/web` — Next.js 14 (app router) + TypeScript + Tailwind (shadcn-style ui). All four apps live here as route groups: `/kyc` (review queue, the deep/polished app), `/refunds` (dashboard), `/vendors` (vendor onboarding), `/flags` (feature-flag admin), `/audit` (global audit log viewer), `/signin`.
- `packages/db` — Drizzle ORM schema (`src/schema/index.ts`), postgres.js client, seed script (`src/seed.ts`). Single shared Postgres database.
- `apps/web/src/platform` — the platform layer. This is the heart of the demo: `audit.ts` (auditedMutation), `data-table.tsx` (generic table), `form.ts` (form scaffold). Treat it as shared infrastructure.
- `docs/` — key-decisions.md, pitch-notes.md, loom-script.md. Keep them accurate when behavior changes.

## Setup and commands

```bash
cp .env.example apps/web/.env.local   # required — provides DATABASE_URL; NEXTAUTH_SECRET is blank
sed -i.bak "s|^NEXTAUTH_SECRET=.*|NEXTAUTH_SECRET=$(openssl rand -base64 32)|" apps/web/.env.local && rm apps/web/.env.local.bak   # required — app refuses to start with a missing/weak/example secret
docker compose up -d                  # Postgres 16 on 127.0.0.1:5432
pnpm install
pnpm db:push && pnpm db:seed          # deterministic seed (PRNG seed=42); local DB only
pnpm dev                              # Next.js on :3000
pnpm build                            # must pass before opening a PR
```

Demo logins: admin@demo.dev/admin123, reviewer@demo.dev/reviewer123, reviewer2@demo.dev/reviewer123, viewer@demo.dev/viewer123.

The demo seed wipes every table (incl. `audit_logs`) inside one transaction and refuses to run when `NODE_ENV=production` or when the `DATABASE_URL` host is not localhost/127.0.0.1 (override: `ALLOW_DEMO_SEED=1`). Do not weaken this guard. `packages/db` throws if `DATABASE_URL` is unset (the seed/provision scripts load `apps/web/.env.local`). Real environments get their first admin from `pnpm db:create-admin --email <email> [--name <name>]`, which prints a random one-time password; never hardcode passwords.

Environment gotchas (verified):

- Use Node 22 (`/usr/local/bin/node`) and the globally installed pnpm 9. Interactive shells may load nvm Node 24 + a newer pnpm whose minimum-release-age policy breaks installs and can corrupt `node_modules`. Run builds/dev in non-interactive shells or with `PATH=/usr/local/bin:$PATH`.
- `caniuse-lite` and `cross-spawn` are pinned in root `package.json` `pnpm.overrides` because the org's pnpm minimum-release-age policy rejects freshly published versions. Do not remove these overrides; if a new transitive dep is rejected, add an override rather than bypassing the policy.
- If routes 404 after dependency changes, the `.next` cache is stale: stop the dev server, `rm -rf apps/web/.next`, restart.

## Safety invariants — never violate these

1. **Every mutation is audited and role-guarded.** Any server action or route that inserts/updates/deletes MUST:
   - run inside `auditedMutation()` (or `createFormAction()` with audit options) so the `audit_logs` row is written atomically in the same Postgres transaction as the mutation, and
   - call `requireRole(...)`/`requireUser()` before any write.
   Never write directly with drizzle outside this path. Read-only queries are exempt.
2. **Read `before` inside the transaction.** Use `readBefore(tx)`, not a pre-transaction query, so audit diffs are correct under concurrency.
3. **RBAC is server-side.** Roles: admin > reviewer > viewer. Viewer is read-only everywhere. Hiding UI controls is never sufficient — enforcement belongs in the server action/route. Crafted requests must fail server-side.
4. **Secrets stay out of the repo.** Never commit `.env.local`, credentials, or tokens. `.env.example` holds placeholders only.
5. **Postgres binds localhost only** in docker-compose (`127.0.0.1:5432`). Do not expose it on other interfaces.
6. **Seeded data is synthetic demo data.** Keep it deterministic; do not add real PII anywhere.

## Working agreements

- Minimal, focused edits; follow existing conventions (server actions in `actions.ts` next to the route, `revalidatePath` after mutations, zod validation at the boundary).
- Shared files (`src/platform/*`, `packages/db/src/schema/*`, `nav.tsx`, `layout.tsx`, seed) are cross-cutting: changes there affect all three apps — keep them generic and coordinate carefully.
- `pnpm build` must pass; run pre-commit hooks if present.
- Branches: integration branch is `prototype`; open PRs against `prototype` unless told otherwise. Never force-push; never merge without explicit instruction.
- **Always auto-PR.** Every change — feature, fix, config — lands via a pull request against `prototype`, never as a direct commit push. Every PR goes through Devin Review; triage every finding (fix, or reject with a stated reason) before the PR is considered done.
- **Tests are mandatory for anything new.** Any new app, entity, mutation, or non-trivial component ships with Playwright e2e coverage in `apps/web/e2e` exercising at least: the happy path end-to-end, the audit row it writes, and a role the feature must reject. `npx playwright test` must pass before the PR opens.
- **Devin Security reviews everything new.** New surface area (routes, actions, schema) gets a security scan pass — scan_new_commits on the repo scan covers merged work; for larger features, request a targeted scan before merge.
- This prototype intentionally omits: connector breadth and citizen-dev affordances (documented in docs/key-decisions.md). Don't "fix" these silently — they are scoped decisions.

## Verification expectations

Before finishing any change: build passes, affected routes return 200, the Playwright suite passes, and at least one audited mutation is exercised end-to-end with its `audit_logs` row verified (actor, action, before→after correct). For UI changes, check both an admin and a non-privileged role.
