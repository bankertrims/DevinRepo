# Rehearse the operator workflow

For the five-minute VP recording, use KYC as the live example. Sign in as the synthetic reviewer, open an **unassigned pending** case, claim it, add a note, approve and point to the timeline. Don't use the rehearsal case for the actual take. A reviewer cannot edit feature flags; prepare a separate synthetic admin tab if showing a flag change.

The refund clip shows a reviewer recording a decision; it does **not** show a transfer to a payment processor. The asset clip shows an assignment with the same audit infrastructure. Neither requires a second live tour.

## Optional longer workshop: demonstrate reuse

Only run this separately from the timed pitch, in a disposable synthetic database. The [vendor](https://github.com/bankertrims/DevinRepo/pull/13) and [asset](https://github.com/bankertrims/DevinRepo/pull/14) implementations are recorded examples if live generation is unsuitable.

> On a feature branch from `prototype`, add a time-off request list with approve/deny decisions for reviewers. Read AGENTS.md. Reuse the shared table, role checks and transactional audit; add deterministic synthetic seeds and Playwright coverage for an allowed decision, its audit entry and a read-only viewer. Build, open a PR and request Review. Do not merge or deploy.

Timing one session measures elapsed delivery on an existing foundation, not human oversight, usage charges or production readiness. Use [the cost test](pitch-notes.md) for the commercial comparison.
