# What makes the first three worth replacing?

Ask for one decision: sponsor ten builders to rebuild KYC, refunds and flags and shadow their existing Power Apps. Power Apps stays authoritative during comparison; no duplicate payments or live flag writes. Only after all three pass should the other 50 engineers onboard and the ten planned apps receive funding. The prototype shows control over decisions and evidence, not proven savings or Power Platform parity.

## What we would give up

Power Apps lets makers change workflows without waiting for an engineering release. It offers Dataverse, connectors, tenant controls, Copilot, Git integration and UI testing. The distinction is not whether Microsoft has AI or tests. It is **who owns the running system and the next change**.

| Demonstrated with synthetic data | Still a production dependency |
|---|---|
| Reviewer claims a KYC case and records a decision | Identity-provider evidence, scoped reads, offboarding, retention |
| Only one pending refund decision wins | Processor idempotency, settlement reconciliation and exception handling |
| Admin changes a flag and can inspect its history | Distribution to live clients, propagation and emergency rollback |
| New workflows reuse auth, tables and audit writes | Support owner, monitoring, recovery and cost of future changes |

## Delivery evidence

| Devin capability | What happened | What not to infer |
|---|---|---|
| Cloud | Three builders worked in parallel against the shared schema | Elapsed time is not spend or combined labor |
| Review | A double-decision race in refunds led to a conditional update | Review cannot determine the client's refund policy |
| Security | Review of role/session handling led to authorization fixes | A scan is not compliance approval |
| Bots | A read-only Slack digest summarized the synthetic audit trail | The bot does not decide cases or approve refunds |

## Three-year cost test (USD, undiscounted)

For each year, compare **stay** (actual Microsoft renewal + maker/admin/support work) with **replace** (remaining Microsoft licensing + Devin subscription and usage + hosting/database + engineering review, maintenance, on-call and security). Charge build, migration, training and dual-run once at the time incurred; do not double-count engineer hours as both salary and opportunity cost. Report roadmap capacity displaced alongside the dollar figure. Do not include the ten proposed tools on either side.

- **Known:** the client reports $250,000/year of Power Apps spend. The invoice may bundle entitlements still needed after migration. A fourth app for already-licensed users need not add a license.
- **Evidence to collect:** Finance obtains retain/retire quotes and effective dates, including flows, capacity and connectors. Engineering logs build, review, support and integration hours at loaded rates. Infra and Security quote their operating costs. Confirm the actual Devin quote before committing.

### Finance decision: pilot now, full rollout only after proof

| Proposed Devin budget | Pilot: 10 engineers | Full rollout: 60 engineers total |
|---|---:|---:|
| Per month at $200 per engineer | $2,000 | $12,000 |
| Three months | $6,000 | $36,000 |
| Annualized at that staffing level | $24,000 | $144,000 |

Request only **$6,000 for a proposed three-month pilot**. Rebuild the three workflows, compare decisions alongside Power Apps and rehearse rollback. Three months is a funding checkpoint, not a promise that every app will be ready to retire.

If all three pass and Finance confirms the cost case, add the remaining 50 engineers for the next ten apps. The full rollout includes the pilot engineers and adds **$10,000/month**, not another $12,000. These are planning budgets, not vendor quotes. Training, engineer time, hosting, migration, support and remaining Microsoft licensing are outside the Devin budget.

## Sources and client discovery

- [Power Apps overview](https://learn.microsoft.com/en-us/power-apps/powerapps-overview) and [Copilot app creation](https://learn.microsoft.com/en-us/power-apps/maker/canvas-apps/ai-conversations-create-app): ask who last changed each app and how long operators waited.
- [Licensing FAQ](https://learn.microsoft.com/en-us/power-platform/admin/powerapps-flow-licensing-faq) and [tenant inventory](https://learn.microsoft.com/en-us/power-platform/admin/power-platform-inventory): ask which users, connectors and flows still need licenses after all three retire.
- [Canvas Git integration](https://learn.microsoft.com/en-us/power-platform/alm/git-integration/canvas-apps-git-integration) and [Test Studio](https://learn.microsoft.com/en-us/power-apps/maker/canvas-apps/test-studio): compare the client's actual release process, not maker versus operator screenshots.
- [Dataverse auditing](https://learn.microsoft.com/en-us/power-platform/admin/manage-dataverse-auditing) and [connector policies](https://learn.microsoft.com/en-us/power-platform/admin/dlp-connector-classification): map which managed controls need an engineering owner.
- [Devin account plans](https://app.devin.ai/settings/plans): confirm the client's commercial terms with its admin.
