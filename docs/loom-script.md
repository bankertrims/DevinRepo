# Speaker notes · three-app replacement pilot

**Target: 4:45.** One section per slide. Use ↓ to advance. Let the four clips play; keep these notes off the shared screen. The first bullet is your opening line.

### 01 · Pilot three replacements | 0:00–0:25
- “We’re asking to pilot a rebuild of your three current apps with ten builders. We’ll run them alongside Power Apps to prove whether one stack can replace it for these workflows.”
- “Only if all three pass will we onboard the other 50 engineers to Devin and build the next ten apps. We’re not asking you to cancel Microsoft today.”

### 02 · What would we be giving up? | 0:25–0:46
- “If Ops needs another field tomorrow, a maker may be able to add it without an engineering release. That’s real value.”
- Microsoft also runs Dataverse, connectors and tenant controls. Our reason to build is control over the running software and its rules—not exclusive access to AI or tests.

### 03 · KYC review | 0:46–1:12
- **Point at the timeline:** one reviewer claims the case, adds a note and approves. The decision and its audit entry commit together.
- If showing it live, do this one case only. “This proves the review workflow. It doesn’t prove that only the right employees can read a real customer’s evidence.”

### 04 · Refunds | 1:12–1:28
- **Point at the selected refund, then the audit entry.** Two reviewers cannot both transition the same pending refund.
- “This approval changes a record, not a bank balance. In shadow mode only the current system may instruct the processor.”

### 05 · Feature flags | 1:28–1:44
- **Show the admin toggle and its previous value.** Same audit mechanism, different permission.
- “We built the control panel. We still need to prove a change—and its rollback—reach the clients that use the flag.”

### 06 · Asset inventory | 1:44–1:58
- **Let the assignment clip run.** A later workflow reused roles and audit history instead of inventing another permissions system.
- “That’s evidence for reuse, not a fourth pilot app or a forecast for ten.”

### 07 · Where Devin earned its place | 1:58–2:23
- Cloud let us build the three workflows in parallel against one schema. Review caught a refund race; the fix checks that a refund is still pending when it writes.
- Security flagged stale role handling. Bots sent a read-only Slack digest. “These help engineers build and inspect the system; none replaces a human approver or an on-call owner.”

### 08 · Which parts can we replace? | 2:23–2:55
- **Replicable:** queues, decisions, role checks and a record of who changed what. You just saw those run.
- **Not supplied by Devin:** a maker studio, a managed connector catalog or tenant-wide governance. A bespoke integration is ours to maintain.
- **Where it can fail:** a revoked reviewer still reads KYC, a refund settles twice, or a rollback misses a client. Security and the workflow owner must test those outcomes before cutover.

### 09 · What must be true for build to win? | 2:55–3:18
- “You spend $250K a year. What will Microsoft actually take off your next renewal if you retire these three? Until Finance has that dated quote, we don’t book a saving.”
- Put integrations, support, security and migration on the build side. Name the roadmap work that moves when engineers take the pager.

### 10 · What did one accepted change cost? | 3:18–4:16
- “Ten builders at our proposed $200 each gives us a $2,000 monthly Devin budget—not a price quote or a number of ACUs.”
- **Explain the meter:** an Agent Compute Unit measures agent work. Investigating, changing code and iterating use compute. Sleeping does not. A difficult integration can use more than a straightforward form; parallel runs still have to be counted.
- **Give an example:** change a refund approval rule. Tag every session, including abandoned attempts and fixes. Count one delivery only after the operator accepts it. On an ACU plan, divide total ACUs by accepted comparable changes.
- **Keep dollars separate:** read billed dollars from the admin’s statement, not from an ACU multiplier. Add human review and support hours at loaded rates. Compare first builds separately from follow-up changes.
- “We’ll report migration-year cost including coexistence, then annual recurring savings after renewal. $100K is the target; it is not a result.”

### 11 · Approve ten builders | 4:16–4:45
- “Give us ten builders and an owner for each workflow. Agree today how we’ll judge matching outcomes, operator time and support burden.”
- The old app is authoritative during shadowing. Reconcile exceptions; test access revocation, restore and rollback. Cut over individually, never twice.
- “Only after all three pass and Finance confirms lower three-year cost and prices the wider rollout do we bring the other 50 onto Devin and fund ten more apps. If one fails, we hold.”
