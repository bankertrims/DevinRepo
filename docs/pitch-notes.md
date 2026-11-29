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
- **Evidence to collect:** Finance obtains retain/retire quotes and effective dates, including flows, capacity and connectors. Engineering logs build, review, support and integration hours at loaded rates. Infra and Security quote their operating costs. An admin reconciles Devin subscription and metered usage to billing; include seats only once. Do not estimate Devin dollars from wall-clock time or ACUs.

### Pilot scorecard: measure agent effort, then price the outcome

The proposed **ten builders × $200 per month = $2,000/month** ($24,000 annualized only if continued for twelve months). This is a project allowance, not a Devin quote, pooled entitlement or promised amount of compute. The running apps do not need Devin seats for operators.

| Capture | How Finance should use it |
|---|---|
| Session ID, app, work type, accepted change ID and date | Tag parent and child sessions; count each once. Include failed, retried and abandoned work. Start with a refund approval-rule change, its review and its tests. |
| Agent Compute Units, **if the contract meters ACUs** | ACUs measure agent work; context gathering, execution and rework affect consumption. Sleeping uses none; waiting on tests generally adds only VM overhead. Sum the period’s attributable ACUs per work type and divide by operator-accepted changes of that type. With no accepted changes, show usage and zero deliveries, not a ratio. |
| Subscription allocation and actual billed usage in dollars | Reconcile the ledger with the invoice, including commitments or overage where applicable. Do not confuse a zero overage with a free build, double-count included usage, or convert ACUs to dollars. On a dollar-metered plan, use the dollar statement directly. |
| Loaded engineer hours, support burden, elapsed delivery time and outcome | Compare accepted first builds to first builds; compare later rule changes to similar changes. Report total attributable billed dollars plus loaded hours per accepted change. Do not extrapolate one app’s complexity to the next ten. |

At the first monthly checkpoint, compare billed Devin spend to the approved budget. Review retries, unexpected integration work and operator acceptance before authorizing further spend; do not auto-expand seats. The prototype session reports do not supply billed dollars.

For the **$100,000 annual savings target**, compare the recurring cost of staying with the recurring cost of operating the replacements, using the actual renewal reduction and allocated Devin, labor and operating costs. Report total year-one cash and loaded labor separately from post-renewal savings and three-year total cost. Reprice the wider rollout before onboarding the other 50.

## Sources and client discovery

- [Power Apps overview](https://learn.microsoft.com/en-us/power-apps/powerapps-overview) and [Copilot app creation](https://learn.microsoft.com/en-us/power-apps/maker/canvas-apps/ai-conversations-create-app): ask who last changed each app and how long operators waited.
- [Licensing FAQ](https://learn.microsoft.com/en-us/power-platform/admin/powerapps-flow-licensing-faq) and [tenant inventory](https://learn.microsoft.com/en-us/power-platform/admin/power-platform-inventory): ask which users, connectors and flows still need licenses after all three retire.
- [Canvas Git integration](https://learn.microsoft.com/en-us/power-platform/alm/git-integration/canvas-apps-git-integration) and [Test Studio](https://learn.microsoft.com/en-us/power-apps/maker/canvas-apps/test-studio): compare the client's actual release process, not maker versus operator screenshots.
- [Dataverse auditing](https://learn.microsoft.com/en-us/power-platform/admin/manage-dataverse-auditing) and [connector policies](https://learn.microsoft.com/en-us/power-platform/admin/dlp-connector-classification): map which managed controls need an engineering owner.
- [How Devin meters usage](https://docs.devin.ai/admin/billing/usage), [session insights](https://docs.devin.ai/product-guides/session-insights#acu-usage) and [account consumption](https://app.devin.ai/settings/analytics?tab=consumption): confirm the client's meter, quote and actual billed dollars with the admin.
