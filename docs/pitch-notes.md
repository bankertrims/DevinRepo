# Pitch notes: replacing Power Apps with owned code

## What Power Apps actually is (the honest capability summary)

Power Apps is genuinely good at some things:
- **Fast CRUD UIs for non-engineers.** Canvas/model-driven apps over Dataverse, drag-and-drop, Power Fx formulas a business analyst can write.
- **Dataverse.** Managed data store with auditing, row-level security, and compliance posture included.
- **Connectors.** ~1,000+ prebuilt integrations (SharePoint, Dynamics, SAP, Salesforce, …) that make glue work trivial.
- **Entra ID native.** SSO, groups, and security trimming come free inside a Microsoft tenant.
- **Power Automate.** Workflow automation wired directly into the same ecosystem.

Any honest replacement pitch has to concede these are real.

## Pricing model (approximate, check current rates)

- **Power Apps Premium: ~$20/user/month** — required for Dataverse and custom connectors.
- Premium connectors (many enterprise systems) are gated behind that tier.
- Power Automate licensing is separate per-user/per-flow.
- For 60 engineers + reviewers/ops staff who touch the apps, licensing compounds linearly with headcount — every new hire who needs access is another seat, forever.

## Where Power Apps is weak for a 60-engineer team

1. **Power Fx is a dead-end skill.** Nobody hires for it, nobody wants to learn it, and nothing transfers to or from mainstream software.
2. **Delegation limits.** Power Fx queries silently delegate poorly at scale — rows get processed client-side past data limits, and apps degrade in ways that are hard to diagnose.
3. **Version control is a binary blob.** Apps export as opaque `.msapp` files. No meaningful diffs, no real code review, no blame, no revert. (The newer source-code unpacking helps marginally and is still painful.)
4. **Testing culture is absent.** No unit tests, no CI in the normal sense; regression protection is manual clicking.
5. **Lock-in.** The apps, the data model, and the workflow logic all live in Microsoft's runtime. Leaving means rebuilding — which is precisely what this prototype demonstrates is cheap.
6. **Licensing scales with people, not value.** Cost grows linearly with headcount regardless of how small each app is.

## The Devin thesis

- **Real code is reviewable, testable, owned.** Every screen in this repo is TypeScript a working engineer can read, diff, test, and revert. The schema is a file, not a service dependency.
- **Devin collapses the build cost.** This entire prototype — platform plus three apps — was built by parallel Devin sessions in one afternoon-equivalent of effort. The historical argument for Power Apps ("we can't afford engineering time for internal tools") weakens every quarter.
- **Marginal cost per new app approaches zero.** The platform layer is built once. Apps 4 through 13 are a schema file, a route, and a table component — the refunds, vendors, and flags apps here are the proof, each a fraction of the KYC app's effort — vendor onboarding was app 4, added in one session.
- **Cost structure inverts.** Instead of ~$20/user/month forever, you pay for compute you already have and Devin time when you want a change. Ownership replaces rent.
- **The concession is real but bounded.** Citizen-dev accessibility, connector breadth, and managed compliance are Power Apps' genuine moats. For an engineering-led org whose apps are internal CRUD+workflow tools, those moats are narrower than the license bill.

## Commercialization: the cost model

The pitch lands when the license bill is compared against the *total* cost of ownership, not just the subscription line.

### What they pay today (fill in with their numbers)

| Cost element | Annual cost | Notes |
|---|---|---|
| Power Apps Premium licenses | $____ (their quoted spend) | ~$20/user/mo × seats; scales linearly with headcount, forever |
| Power Automate licenses | $____ | Separate per-user/per-flow licensing, often forgotten |
| Maintenance headcount | $____ | Citizen devs / Power Platform admins keeping apps alive; loaded salary × FTEs |
| Degradation & rework | real but unpriced | Delegation-limit bugs, binary-blob version control, no tests — regressions found by users, fixed blind |
| Lock-in premium | risk, not cash | Exit cost grows with every app added; each new app deepens the dependency |

Key point: the license number they quoted is the *floor* of their spend, not the total. Headcount to maintain is usually the larger line, and it buys no equity — next year the bill is identical.

### What the Devin path costs

| Cost element | Cost shape | Notes |
|---|---|---|
| Devin usage (build + change requests) | $____ per their consumption page / Devin admin | Usage-based; paid when work happens, not per seat per month |
| Infrastructure | negligible | Postgres + a Next.js host — compute they already operate |
| Maintenance | absorbed by the existing eng team | It's normal TypeScript in git — no specialist role needed; any of the 60 engineers can read, diff, test, and revert it |
| Marginal cost of app N+1 | approaches zero | Platform layer is built once; apps 4–13 are a schema file + a route + the shared table/form components. The refunds and flags apps in this repo are the proof |

### The structural argument

- **Rent vs. ownership.** Power Apps cost scales with *people* (seats) regardless of value delivered. Devin cost scales with *work* — you pay when something is built or changed. Steady-state internal tooling needs little change, so steady-state cost collapses.
- **Headcount reallocation, not addition.** Their Power Apps maintainers are a sunk specialist cost; the generated codebase is maintainable by the engineers they already employ.
- **Cost asymmetry compounds.** Every year: license bill repeats (and grows with hiring). Owned code: build cost is one-time; only deltas cost anything.
- **Fill-in formula for the room:** 3-year TCO = 3 × (licenses + maintenance FTE cost) vs. initial Devin build + 3 × (small change budget). When both sides use their real numbers, the crossover is usually inside year one.

## What the Devin product surface contributes (demo mapping)

| Product | Evidence in this project |
|---|---|
| Devin Cloud | 4 parallel builder sessions shipped the apps; 7 parallel remediation sessions turned scan findings into PRs; all coordinated from one parent session |
| Devin Review | 4+ review rounds on the rollup PR; race conditions and audit atomicity bugs caught and fixed before merge |
| Devin Security | Deep scan (7 findings, all remediated) + a custom invariant scan that mechanically enforces the platform contract: no mutation without audit + role guard |
| Devin Bots | Ops Copilot: answers audit-trail questions and writes weekly ops digests straight from the audit log — and independently caught seed-data inconsistencies |

### Other bot use cases worth naming in the room

1. **Scan-finding triage bot** — new security finding → severity triage → remediation session kicked off automatically. Closes the loop with zero human glue.
2. **Anomaly alerts** — refund volume spike or unusual approval rate → Slack alert. The audit log makes this a query, not a feature request.
3. **Audit Q&A for auditors/compliance** — "who approved refunds over $500 last month?" answered from owned data without giving auditors app access.
4. **PR shepherding bot** — watches open PRs, nudges stale ones, rebases, re-runs checks.
5. **Weekly ops digest** (already live) — aging escalations, flag changes, refund anomalies, posted to Slack on a schedule.

## Recommendation framing

Build if: internal tools serve engineers/ops, integrations are few and stable, and ownership/testability matter. Buy if: the apps are maintained by non-technical business units, sit on dozens of connectors, or live under compliance requirements the team can't staff for.
