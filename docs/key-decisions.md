# Key decisions

**Test a workflow, not a low-code platform.** We chose one deep KYC case journey (claim → note → decision → history) because it crosses access, state and evidence boundaries. Refunds and flags exercise different permissions and reuse the same plumbing. The [three-app snapshot](https://github.com/bankertrims/DevinRepo/tree/fab714ad893c0366636c63a0463ec0e966015241) is the timeboxed prototype. Vendor onboarding and asset inventory are later reuse demonstrations, not two more production replacements.

**Make an audit entry part of the write.** A refund should never show “approved” without a corresponding decision record. Server actions enforce roles, read prior state inside the transaction, change the record and insert the audit row together. A conditional pending-state update prevents two reviewers from deciding the same refund. That gives us consistency, not tamper-proof retention or proof that a payment processor returned money.

**Share the parts that repeat.** Next.js, TypeScript and Postgres keep the paths from a click to the database short enough to inspect. Tables, form validation, authentication and audit writes are shared; eligibility for a KYC decision or a flag change stays with each workflow. Separate Devin sessions could build against that contract. Reusing it did not eliminate the cost of integration, review or support.

**Leave production dependencies visible.** The seed is synthetic and local; credentials stand in for enterprise identity. We did not build the maker studio, managed connectors, tenant-wide data policies, KYC provider integration or a flag distribution service. Production requires identity lifecycle, record-level access, a retention policy and tested recovery. Engineering takes responsibility for those where Microsoft previously did.

**Choose build, with a way to stop.** Replace the three existing workflows one at a time. Keep each Power App available until operators reconcile outcomes and the owner rehearses rollback. Fund the next ten only when all three meet agreed operator and control targets and Finance confirms lower three-year cost.
