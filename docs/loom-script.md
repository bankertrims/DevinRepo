### 01 · Pilot three replacements | 0:00–0:52

"Hey! My name is Travis, and I work at Cognition. This video is intended for our prospective client, the VP of Engineering."

"I understand that you currently pay around two hundred and fifty thousand dollars a year for Microsoft Power Apps. The goal today is to show you how Devin can help bring those costs down and give you more control over your apps."

"We’re asking to pilot a rebuild of your three current apps with ten of your engineers. We’ll run the rebuilds alongside Power Apps to see whether one stack can replace it for these workflows. Only if all three pass will we bring the other fifty engineers onto Devin to build the next ten apps. We’re not asking you to cancel Microsoft today."

### 02 · What would we be giving up? | 0:52–1:12

"First, what are you paying Microsoft for? If Ops needs another field on a form, a maker can often add it without waiting for Engineering. Microsoft also runs the platform and maintains the connectors. With owned code, you get control over the next change, but you own the upkeep."

### 03 · KYC review | 1:12–1:30

"Here’s the KYC queue. A reviewer claims a case, adds a note and approves it. Look at the history: the next reviewer can see who made the decision and why. The decision and its audit entry are saved together, or neither is saved."

### 04 · Refunds | 1:30–1:45

"In refunds, two reviewers might open the same request. Only the first decision goes through. This records an approval; it doesn’t move money. During the pilot, only the existing system contacts the payment processor."

### 05 · Feature flags | 1:45–2:00

"Feature flags use the same history, but only an admin can change a flag. Here’s the old value and the new one. Before cutover, we’d verify that a real client receives the change and the rollback."

### 06 · Asset inventory | 2:00–2:14

"This asset inventory came later. Assigning a laptop reused the same roles and audit history. That’s evidence we can reuse the platform, not a fourth pilot app we’re asking you to fund."

### 07 · Where Devin earned its place | 2:14–2:37

"Devin Cloud let us build the three workflows in parallel. Devin Review caught the refund race. Devin Security found that a demoted user could retain an old role. And Devin Bots sent Ops a read-only Slack digest of aging cases. The bot reports; a person still decides."

### 08 · Which parts can we replace? | 2:37–3:04

"So what’s replicable? The queues, approval rules and audit trails you just saw. What doesn’t come with Devin is Microsoft’s maker studio, managed connector catalog or tenant-wide governance."

"Here’s where the risk lies. If someone leaves the KYC team on Friday, can they still read a case on Monday? That’s a test we need to pass with your identity system, not ours."

### 09 · What must be true for build to win? | 3:04–3:25

"For Finance, the first question is what actually comes off your Microsoft renewal. Then count migration, hosting, security and support on the build side. If an engineer takes the pager for refunds, what roadmap work gets pushed back? That belongs in the comparison too."

### 10 · What did one accepted change cost? | 3:25–4:15

"For ten builders, our proposed two hundred dollars each comes to two thousand dollars a month. That’s a budget, not a price quote or a number of ACUs."

"An Agent Compute Unit, or ACU, measures agent work, not seats or elapsed time. Take a change to a refund rule. On an ACU plan, count every session, including retries. Divide total ACUs by the number of comparable changes Ops accepts. That tells us about capacity."

"For cost, use the actual bill, not an ACU conversion. Add human review time and separate the parallel-run year from steady-state costs. Saving a hundred thousand dollars a year is the target, not a result."

### 11 · Approve ten builders | 4:15–4:45

"My recommendation is to build. Give us ten engineers and an owner for each workflow. Compare decisions side by side, resolve mismatches and rehearse rollback before each cutover."

"Only when all three owners sign off, Finance confirms lower three-year cost, and we’ve priced the wider rollout do we onboard the other fifty engineers and fund the next ten apps. If one workflow falls short, its Power App stays live and expansion waits."
