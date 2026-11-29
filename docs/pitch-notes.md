# What makes the first three worth replacing?

Ask for one decision: sponsor replacements for KYC, refunds and flags. Do not fund the planned ten yet. The prototype shows engineering control over how a decision is authorized, persisted and explained. It does not establish savings.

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
- **Example, not a forecast:** if Finance can remove half that bill only after six months, the license reduction over three years is $125,000 × 2.5 = **$312,500**. If all additional build and operating costs versus staying are lower than that, build is cheaper. If renewal cannot change, the license saving is zero.
- **Evidence to collect:** Finance obtains retain/retire quotes and effective dates, including flows, capacity and connectors. Engineering logs build, review, support and integration hours at loaded rates. Infra and Security quote their operating costs. An admin reconciles Devin subscription and metered usage to billing; include seats only once. Do not estimate Devin dollars from wall-clock time or ACUs.

### Can we save $100,000 a year?

Use the proposed **$200 per funded engineer per month as a project budget, not a Devin price or throughput guarantee**. If the entire license bill goes away, total incremental annual spend must not exceed $150,000 to meet the target. App operators don't need Devin to use the running app.

| Funded builders | Annual Devin budget | Left for all other net costs at full retirement | Left at 50% retirement |
|---:|---:|---:|---:|
| 60 | $144,000 | $6,000 | −$119,000 |
| 10 | $24,000 | $126,000 | $1,000 |
| 5 | $12,000 | $138,000 | $13,000 |

Start with five funded builders; log the actual usage for all sessions, retries and reviews, plus human integration and support time. A first-month measurement is useful even if no production cutover fits in it: cost one accepted workflow slice and one follow-up change, not a count of generated screens. With a $1,000 monthly pool, estimated comparable slices per month = pool ÷ measured billed dollars per accepted slice, capped by reviewer and integration capacity. This only applies where the contract actually permits pooling. If $200 meant a single shared monthly budget, its annual total is $2,400 instead.

Keep year-one and steady-state savings separate. Six months of full-price coexistence leaves at most $125,000 of first-year license relief. With the five-builder budget that leaves only $13,000 for **all** remaining incremental costs to hit the year-one target. Count a shared developer subscription against this portfolio only to the extent Finance can justify that allocation; don't shift project costs to unrelated initiatives to make the result pass.

## Sources and client discovery

- [Power Apps overview](https://learn.microsoft.com/en-us/power-apps/powerapps-overview) and [Copilot app creation](https://learn.microsoft.com/en-us/power-apps/maker/canvas-apps/ai-conversations-create-app): ask who last changed each app and how long operators waited.
- [Licensing FAQ](https://learn.microsoft.com/en-us/power-platform/admin/powerapps-flow-licensing-faq) and [tenant inventory](https://learn.microsoft.com/en-us/power-platform/admin/power-platform-inventory): ask which users, connectors and flows still need licenses after all three retire.
- [Canvas Git integration](https://learn.microsoft.com/en-us/power-platform/alm/git-integration/canvas-apps-git-integration) and [Test Studio](https://learn.microsoft.com/en-us/power-apps/maker/canvas-apps/test-studio): compare the client's actual release process, not maker versus operator screenshots.
- [Dataverse auditing](https://learn.microsoft.com/en-us/power-platform/admin/manage-dataverse-auditing) and [connector policies](https://learn.microsoft.com/en-us/power-platform/admin/dlp-connector-classification): map which managed controls need an engineering owner.
- [Devin pricing](https://devin.ai/pricing) and [account consumption](https://app.devin.ai/settings/analytics?tab=consumption#analytics-consumption-dashboard): use the client's scoped quote and actual billed dollars.
