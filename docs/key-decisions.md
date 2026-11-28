# Key decisions

## Scope rationale

**Platform layer + 1 deep app + 3 thin apps.** The argument we needed to test was not "can we rebuild one Power App" — obviously yes — but "does the marginal cost of the *next* app collapse when the foundation is owned code?" So the prototype invests in the shared layer (audit middleware, generic data table, form scaffold, RBAC, seed tooling) and proves reuse with one polished app (KYC queue) plus deliberately thin ones (refunds, vendor onboarding, feature flags) that cost almost nothing because the platform already exists.

The build itself is part of the evidence: the scaffold was written once, then the three apps were built in parallel by separate Devin sessions against the same schema, with no coordination beyond the platform contract. Vendor onboarding was added afterwards as the fourth app in a single session — the marginal-cost thesis tested on its own prediction. That is the delivery model being pitched.

## Tradeoffs we accepted

**Chose real-code ownership over citizen-developer accessibility.** A support lead will not edit TypeScript. We are betting the team has (or can access) engineering capacity, and that Devin lowers that bar further: a non-engineer describes the change, Devin writes the code, an engineer reviews the PR. In exchange we get version control with real diffs, code review, tests, CI, and the ability to hire against mainstream skills instead of Power Fx.

**Conceded connector breadth.** Power Apps ships ~1,000+ prebuilt connectors. We write REST clients by hand. For a 60-person engineering org this is usually a handful of integrations, not hundreds, and modern SDKs + AI codegen make each one hours, not weeks. But if the value of the current stack is mostly "glue to many SaaS systems," this advantage is real and ours is weaker.

**Conceded managed compliance.** Dataverse brings Microsoft's compliance posture (auditing, DLP policies, residency, certs) out of the box. We replicate the *audit trail* mechanically, but SOC2-evidence-grade controls, DLP enforcement, and data residency become our operational responsibility. For internal tools holding sensitive data, that cost must be counted.

**Chose boring, ownable infrastructure.** Postgres + Docker rather than a managed service for the prototype. Production would be any managed Postgres; the point is the schema is ours either way.

## Honest gaps

1. **No citizen-dev path.** Non-engineers cannot self-serve changes without Devin or an engineer in the loop.
2. **Connectors are manual.** Each integration is bespoke work, even if cheap.
3. **Compliance is DIY.** Audit logging exists; the managed-compliance umbrella does not.
4. **Auth is demo-grade.** Credentials provider stands in for SSO. Swapping in Entra ID/OIDC is config-level work, but it is not done here.
5. **No offline/mobile story.** Power Apps mobile runtime is genuinely convenient; we ship responsive web only.
6. **Thin apps are thin.** Refunds, vendor onboarding, and feature flags intentionally skip edge cases (partial refunds, vendor reassessment cycles, flag targeting rules) to keep the scope honest about effort.
