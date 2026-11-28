import bcrypt from "bcryptjs";
import { db } from "./index";
import { users, kycCases, refunds, featureFlags, assets, auditLogs } from "./schema";

// Deterministic PRNG so reseeds are stable
let seedNum = 42;
function rand() {
  seedNum = (seedNum * 1103515245 + 12345) % 2147483648;
  return seedNum / 2147483648;
}
function pick<T>(arr: T[]): T {
  return arr[Math.floor(rand() * arr.length)];
}
function daysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}
// a timestamp strictly after `base`, within `maxDays` days
function after(base: Date, maxDays: number) {
  const d = new Date(base);
  d.setTime(d.getTime() + Math.floor(rand() * maxDays * 24 * 3600 * 1000) + 60000);
  return d > new Date() ? new Date() : d;
}
// a timestamp strictly before `base`, within `maxDays` days
function before(base: Date, maxDays: number) {
  const d = new Date(base);
  d.setTime(d.getTime() - Math.floor(rand() * maxDays * 24 * 3600 * 1000) - 60000);
  return d;
}

const FIRST = [
  "Ava", "Liam", "Maya", "Noah", "Zoe", "Ethan", "Priya", "Mateo", "Ines",
  "Kofi", "Hana", "Diego", "Sofia", "Omar", "Lena", "Ravi", "Nina", "Tomas",
  "Aisha", "Marco",
];
const LAST = [
  "Chen", "Patel", "Garcia", "Kim", "Novak", "Mensah", "Tanaka", "Rivera",
  "Okafor", "Haddad", "Schmidt", "Silva", "Ivanov", "Rossi", "Dubois",
  "Kowalski", "Nguyen", "Hassan", "Costa", "Weber",
];
const DOC_TYPES = [
  "passport",
  "drivers_license",
  "utility_bill",
  "bank_statement",
  "proof_of_address",
  "tax_id",
];
const REFUND_REASONS = [
  "Duplicate charge",
  "Service not delivered",
  "Accidental purchase",
  "Billing error",
  "Customer dissatisfied",
  "Subscription cancellation",
  "Fraudulent transaction claim",
];
const ASSET_CATALOG = {
  laptop: [
    "MacBook Pro 14\"",
    "MacBook Air 15\"",
    "Dell XPS 13",
    "ThinkPad X1 Carbon",
    "HP EliteBook 840",
  ],
  monitor: [
    "Dell UltraSharp 27\"",
    "LG UltraFine 32\"",
    "Samsung Odyssey G7",
    "BenQ PD2705Q",
  ],
  peripheral: [
    "Logitech MX Master 3S",
    "Apple Magic Keyboard",
    "CalDigit TS4 Dock",
    "Jabra Evolve2 65",
    "Logitech Brio 4K",
  ],
  other: ["YubiKey 5C NFC", "iPad Pro 11\"", "Poly Sync 20", "Wacom Intuos Pro"],
} as const;
const ASSET_TYPES = [
  "laptop",
  "laptop",
  "laptop",
  "monitor",
  "monitor",
  "peripheral",
  "peripheral",
  "other",
] as const;
const ASSET_TYPE_PREFIX = { laptop: "LT", monitor: "MN", peripheral: "PH", other: "OT" } as const;
const ASSET_STATUSES = [
  "available",
  "available",
  "available",
  "assigned",
  "assigned",
  "assigned",
  "assigned",
  "retired",
  "retired",
] as const;

const LOCAL_DB_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

// Demo seed wipes every table (incl. audit_logs) and inserts fixed-password
// demo accounts, so it only runs against a local development database.
function assertLocalDemoDatabase() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to run the demo seed with NODE_ENV=production.");
  }
  let host: string;
  try {
    host = new URL(process.env.DATABASE_URL ?? "").hostname;
  } catch {
    throw new Error("Refusing to run the demo seed: DATABASE_URL is not a valid URL.");
  }
  if (!LOCAL_DB_HOSTS.has(host) && process.env.ALLOW_DEMO_SEED !== "1") {
    throw new Error(
      `Refusing to run the demo seed against non-local database host "${host}". ` +
        "Set ALLOW_DEMO_SEED=1 to override (this deletes ALL data, including the audit log).",
    );
  }
}

async function main() {
  assertLocalDemoDatabase();
  const summary = await db.transaction(async (tx) => {
    console.log("Clearing existing data...");
    await tx.delete(auditLogs);
    await tx.delete(kycCases);
    await tx.delete(refunds);
    await tx.delete(featureFlags);
    await tx.delete(assets);
    await tx.delete(users);

    console.log("Seeding users...");
    const hash = (pw: string) => bcrypt.hashSync(pw, 10);
    const [admin, reviewer1, reviewer2, viewer] = await tx
      .insert(users)
      .values([
        { email: "admin@demo.dev", name: "Admin User", passwordHash: hash("admin123"), role: "admin" as const },
        { email: "reviewer@demo.dev", name: "Rita Reviewer", passwordHash: hash("reviewer123"), role: "reviewer" as const },
        { email: "reviewer2@demo.dev", name: "Ray Reviewer", passwordHash: hash("reviewer123"), role: "reviewer" as const },
        { email: "viewer@demo.dev", name: "Vic Viewer", passwordHash: hash("viewer123"), role: "viewer" as const },
      ])
      .returning();
    const reviewers = [reviewer1, reviewer2];

    console.log("Seeding KYC cases...");
    const statuses = ["pending", "pending", "pending", "approved", "approved", "rejected", "escalated"] as const;
    const tiers = ["low", "low", "medium", "medium", "high"] as const;
    const caseRows = Array.from({ length: 50 }, (_, i) => {
      const name = `${pick(FIRST)} ${pick(LAST)}`;
      const docCount = 1 + Math.floor(rand() * 4);
      const docs = Array.from(
        new Set(Array.from({ length: docCount }, () => pick(DOC_TYPES))),
      );
      const status = pick(statuses);
      const created = daysAgo(Math.floor(rand() * 45));
      return {
        customerName: name,
        customerEmail: `${name.toLowerCase().replace(/ /g, ".")}@example.com`,
        status,
        riskTier: pick(tiers),
        submittedDocs: docs,
        assignedReviewerId: status === "pending" && rand() < 0.3 ? null : pick(reviewers).id,
        notes: status === "escalated" ? "Escalated: document mismatch, needs compliance review." : null,
        createdAt: created,
        updatedAt: after(created, 10),
      };
    });
    const insertedCases = await tx.insert(kycCases).values(caseRows).returning();

    console.log("Seeding refunds...");
    const refundStatuses = ["pending", "pending", "approved", "approved", "denied"] as const;
    const currencies = ["USD", "USD", "USD", "EUR", "GBP"];
    const refundRows = Array.from({ length: 40 }, () => {
      const name = `${pick(FIRST)} ${pick(LAST)}`;
      const status = pick(refundStatuses);
      const created = daysAgo(Math.floor(rand() * 30));
      return {
        amount: (Math.floor(rand() * 50000) / 100 + 5).toFixed(2),
        currency: pick(currencies),
        status,
        customerName: name,
        reason: pick(REFUND_REASONS),
        processedAt: status === "pending" ? null : after(created, 12),
        createdAt: created,
        updatedAt: created,
      };
    });
    const insertedRefunds = await tx.insert(refunds).values(refundRows).returning();

    console.log("Seeding feature flags...");
    const flagRows = [
      { key: "kyc.auto_assign", description: "Auto-assign new KYC cases to the least-loaded reviewer", enabled: true, rolloutPct: 100, environment: "production" },
      { key: "kyc.ocr_extraction", description: "OCR extraction of submitted identity documents", enabled: true, rolloutPct: 50, environment: "production" },
      { key: "refunds.instant_payout", description: "Instant payout rail for approved refunds under $100", enabled: false, rolloutPct: 0, environment: "production" },
      { key: "refunds.bulk_approve", description: "Allow bulk approval of low-value refunds", enabled: true, rolloutPct: 25, environment: "staging" },
      { key: "platform.dark_mode", description: "Dark mode theme across the console", enabled: true, rolloutPct: 100, environment: "production" },
      { key: "platform.new_audit_view", description: "Redesigned audit log timeline view", enabled: false, rolloutPct: 10, environment: "staging" },
      { key: "kyc.sanctions_check_v2", description: "New sanctions screening provider integration", enabled: false, rolloutPct: 0, environment: "production" },
      { key: "refunds.customer_portal", description: "Self-serve refund status portal for customers", enabled: false, rolloutPct: 5, environment: "production" },
    ];
    const insertedFlags = await tx.insert(featureFlags).values(flagRows).returning();

    console.log("Seeding assets...");
    // Each asset enters inventory as `available`; later lifecycle events
    // (assign/retire) are dated strictly after creation and reflected in
    // updatedAt, so the audit trail never contradicts the row state.
    type AssetLifecycle = {
      assignedAt?: Date;
      retiredAt?: Date;
      assigneeBeforeRetire?: string;
    };
    const nowMs = Date.now();
    const assetRows = Array.from({ length: 30 }, (_, i) => {
      const type = pick(ASSET_TYPES);
      const status = pick(ASSET_STATUSES);
      const created = daysAgo(Math.floor(rand() * 240));
      // Scale event windows to the time since creation so chained lifecycle
      // events stay strictly ordered instead of clamping onto "now".
      const headroom = Math.max(1, Math.floor((nowMs - created.getTime()) / 86400000));
      const lifecycle: AssetLifecycle = {};
      let assignedTo: string | null = null;
      let updatedAt = created;
      if (status === "assigned") {
        assignedTo = `${pick(FIRST)} ${pick(LAST)}`;
        lifecycle.assignedAt = after(created, Math.max(1, Math.floor(headroom * 0.6)));
        updatedAt = lifecycle.assignedAt;
      } else if (status === "retired") {
        // Some retired assets were assigned first; retiring clears assignee.
        if (rand() < 0.6) {
          lifecycle.assigneeBeforeRetire = `${pick(FIRST)} ${pick(LAST)}`;
          lifecycle.assignedAt = after(created, Math.max(1, Math.floor(headroom * 0.4)));
          lifecycle.retiredAt = after(lifecycle.assignedAt, Math.max(1, Math.floor(headroom * 0.4)));
        } else {
          lifecycle.retiredAt = after(created, Math.max(1, Math.floor(headroom * 0.6)));
        }
        updatedAt = lifecycle.retiredAt!;
      }
      return {
        name: pick(ASSET_CATALOG[type]),
        type,
        status,
        assignedTo,
        serialNumber: `${ASSET_TYPE_PREFIX[type]}-${2022 + Math.floor(rand() * 3)}-${String(1000 + i)}`,
        purchaseDate: before(created, 120),
        createdAt: created,
        updatedAt,
        lifecycle,
      };
    });
    const insertedAssets = await tx
      .insert(assets)
      .values(assetRows.map(({ lifecycle: _omit, ...row }) => row))
      .returning();

    console.log("Seeding audit history...");
    const auditRows: (typeof auditLogs.$inferInsert)[] = [];
    for (const c of insertedCases) {
      auditRows.push({
        actorId: reviewer1.id,
        actorEmail: reviewer1.email,
        action: "kyc.case.created",
        entity: "kyc_case",
        entityId: c.id,
        before: null,
        after: { customerName: c.customerName, status: "pending" },
        createdAt: c.createdAt,
      });
      if (c.status !== "pending") {
        const actor = reviewers.find((r) => r.id === c.assignedReviewerId) ?? reviewer1;
        auditRows.push({
          actorId: actor.id,
          actorEmail: actor.email,
          action: `kyc.case.${c.status}`,
          entity: "kyc_case",
          entityId: c.id,
          before: { status: "pending" },
          after: { status: c.status },
          createdAt: c.updatedAt,
        });
      }
    }
    for (const f of insertedFlags) {
      // A flag that was later ramped was created at rollout 0; one never
      // ramped keeps its current rollout at creation. No-op 0→0 updates
      // and out-of-order timestamps would make the audit trail lie.
      const ramped = f.rolloutPct > 0 && rand() < 0.5;
      const createdAt = daysAgo(6 + Math.floor(rand() * 14));
      auditRows.push({
        actorId: admin.id,
        actorEmail: admin.email,
        action: "feature_flag.created",
        entity: "feature_flag",
        entityId: f.id,
        before: null,
        after: { key: f.key, enabled: f.enabled, rolloutPct: ramped ? 0 : f.rolloutPct },
        createdAt,
      });
      if (ramped) {
        auditRows.push({
          actorId: admin.id,
          actorEmail: admin.email,
          action: "feature_flag.updated",
          entity: "feature_flag",
          entityId: f.id,
          before: { rolloutPct: 0 },
          after: { rolloutPct: f.rolloutPct },
          createdAt: after(createdAt, 4),
        });
      }
    }
    for (const r of insertedRefunds) {
      if (r.status !== "pending") {
        const actor = rand() < 0.5 ? reviewer1 : reviewer2;
        auditRows.push({
          actorId: actor.id,
          actorEmail: actor.email,
          action: `refund.${r.status}`,
          entity: "refund",
          entityId: r.id,
          before: { status: "pending" },
          after: { status: r.status },
          createdAt: r.processedAt ?? r.createdAt,
        });
      }
    }
    for (const [i, a] of insertedAssets.entries()) {
      const lc = assetRows[i].lifecycle;
      auditRows.push({
        actorId: admin.id,
        actorEmail: admin.email,
        action: "asset.created",
        entity: "asset",
        entityId: a.id,
        before: null,
        after: { name: a.name, type: a.type, serialNumber: a.serialNumber, status: "available" },
        createdAt: a.createdAt,
      });
      // Assign/retire are gated to admin+reviewer, so only those roles act.
      const assetActor = () => pick([admin, reviewer1, reviewer2]);
      if (lc.assigneeBeforeRetire) {
        const actor = assetActor();
        auditRows.push({
          actorId: actor.id,
          actorEmail: actor.email,
          action: "asset.assigned",
          entity: "asset",
          entityId: a.id,
          before: { status: "available", assignedTo: null },
          after: { status: "assigned", assignedTo: lc.assigneeBeforeRetire },
          createdAt: lc.assignedAt!,
        });
      }
      if (a.status === "assigned") {
        const actor = assetActor();
        auditRows.push({
          actorId: actor.id,
          actorEmail: actor.email,
          action: "asset.assigned",
          entity: "asset",
          entityId: a.id,
          before: { status: "available", assignedTo: null },
          after: { status: "assigned", assignedTo: a.assignedTo },
          createdAt: lc.assignedAt!,
        });
      } else if (a.status === "retired") {
        const actor = assetActor();
        auditRows.push({
          actorId: actor.id,
          actorEmail: actor.email,
          action: "asset.retired",
          entity: "asset",
          entityId: a.id,
          before: lc.assigneeBeforeRetire
            ? { status: "assigned", assignedTo: lc.assigneeBeforeRetire }
            : { status: "available", assignedTo: null },
          after: { status: "retired", assignedTo: null },
          createdAt: lc.retiredAt!,
        });
      }
    }
    await tx.insert(auditLogs).values(auditRows);

    return `Done: 4 users, ${insertedCases.length} KYC cases, ${insertedRefunds.length} refunds, ${insertedFlags.length} flags, ${insertedAssets.length} assets, ${auditRows.length} audit entries.`;
  });
  console.log(summary);
  console.log("Logins: admin@demo.dev/admin123, reviewer@demo.dev/reviewer123, viewer@demo.dev/viewer123");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
