# Loom script — 5-minute demo outline

Target: 5 minutes. Tone: honest, not salesy. Audience: eng leadership deciding build-vs-buy on internal tools.

## 0:00–0:45 — Power Apps' real value (concede it first)
- "Power Apps is genuinely good: non-engineers ship CRUD apps fast, Dataverse gives you auditing and compliance, connectors glue everything to everything."
- "So the question isn't 'is it bad' — it's what it costs us: ~$20/user/month forever, Power Fx nobody hires for, version control as binary blobs, no tests, and total lock-in."

## 0:45–2:45 — Demo: KYC app + audit log
- Sign in as reviewer@demo.dev → land on `/kyc`.
- Filter the queue by status=pending, risk tier=high. Point out: sorting, filtering, pagination are one shared component — every app gets them free.
- Open a case. Show docs, risk tier, notes.
- Assign it to yourself, add a note, approve it. (Only the assignee or an admin can decide a case; only admins reassign or decide escalated cases.)
- Scroll the case's audit timeline: every action stamped who/when/what with before→after values.
- Jump to `/flags`, toggle a flag, show the change appear in the history view: "the audit trail isn't a compliance afterthought — it's a product feature."
- Flash `/refunds` and `/vendors` briefly: stat cards, approve one pending refund, approve one pending vendor. "These whole apps were thin slices on the platform — that's the point."

## 2:45–3:45 — How it was built
- "The platform layer — audit middleware, data table, form scaffold, RBAC — was written once. Then three Devin sessions built the three apps in parallel against the same schema, each opening its own PR."
- Show the repo: `src/platform/` is small. "Apps 4–13 are a schema file plus a route. Marginal cost per app approaches zero; the license bill does the opposite."

## 3:45–4:30 — Honest gaps
- Citizen developers: gone. Non-engineers can't self-serve without Devin or an engineer in the loop.
- Connectors: Power Apps' ~1,000 prebuilt integrations vs. our hand-written REST clients. Fine when you have five integrations, painful at fifty.
- Managed compliance: Microsoft's umbrella vs. our responsibility. We replicate the audit trail, not the certifications.
- "If your internal tools are run by business units on dozens of connectors, keep paying Microsoft. That's not us."

## 4:30–5:00 — Recommendation + next steps
- Recommendation: build. We're an engineering org; our tools are internal CRUD+workflow; ownership and testability beat drag-and-drop.
- Next steps if we proceed: swap demo auth for Entra ID/OIDC SSO (config-level), pick one production Power App to migrate as the pilot, write the two or three real connectors we actually need.
- Next steps if we don't: nothing is lost — this repo is the migration-cost benchmark and the negotiation lever for renewal.
- Close: "The question I'd leave you with: which do we trust more — our ability to own five integrations, or Microsoft's pricing team never raising the seat price?"
