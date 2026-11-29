# Migration wave plan — framework

Fill this in with the customer's app portfolio (30 minutes with their IT/Power Platform lead). The wave assignment rules do the rest.

## Inventory worksheet

One row per existing Power App:

| Field | Why it matters |
|---|---|
| App name + purpose | — |
| Monthly active users / seats | Directly prices the license line it displaces |
| Connectors used | The #1 migration blocker; count and criticality |
| Data store (Dataverse / SharePoint / other) | Determines data-migration effort |
| Complexity (screens, entities, automations) | Sizes the regeneration session |
| Maintainer type (citizen dev / IT / engineering) | Citizen-dev-only apps are the hardest sell — keep or train |
| Compliance scope (PII, SOX, HIPAA, none) | May force "buy" regardless of economics |
| Change frequency | Low-change apps show the steadiest savings |

## Wave assignment rules

- **Wave 1 (pilot, weeks 1–4):** 2 apps. Zero or one non-critical connector, CRUD-plus-workflow shape, users are ops/engineering, no compliance scope, low change frequency. This is the measurement instrument: Devin usage cost per app is captured here.
- **Wave 2 (weeks 5–12):** the next 5–8 apps matching wave-1 criteria plus simple connector needs. Platform layer absorbs them; marginal cost per app should visibly fall.
- **Wave 3 (quarter 2+):** connector-heavy or compliance-scoped apps — evaluated case by case. Some should honestly stay on Power Apps; that's fine, the savings are already banked.
- **Never migrate:** apps whose only maintainer is a non-technical business unit and that work fine. The pitch doesn't need 100% migration to win.

## Success metrics for the pilot (put these on the scoreboard)

| Metric | Target | Measured how |
|---|---|---|
| Devin cost per regenerated app | ≪ the per-seat rent the app displaces | Devin consumption, tagged to pilot sessions |
| Wall-clock: prompt to working PR | under 30 minutes | Timed live |
| Seats displaced per wave | count × $20/mo × 12 | Their license report |
| Regression escapes | zero | Playwright suite in CI |
| Audit coverage of mutations | 100% | Invariant scan |

## Conversation starters for the IT lead

1. Which apps break most often, and how do you find out? (Delegation limits, silent failures.)
2. When did you last revert a change in a Power App? How long did it take? (Binary-blob version control.)
3. How many seats are you paying for that exist only so someone can approve or view? (Per-seat rent on read-only users.)
4. Which apps haven't changed in six months? (Steady-state cost collapse argument.)
5. Who maintains each app — and what happens when they leave? (Power Fx dead-end, key-person risk.)
