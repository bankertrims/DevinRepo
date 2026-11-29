import { sql } from "drizzle-orm";
import {
  pgTable,
  uuid,
  text,
  integer,
  boolean,
  timestamp,
  numeric,
  jsonb,
  pgEnum,
} from "drizzle-orm/pg-core";

export const roleEnum = pgEnum("role", ["admin", "reviewer", "viewer"]);

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  mustRotatePassword: boolean("must_rotate_password").notNull().default(false),
  role: roleEnum("role").notNull().default("viewer"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const kycStatusEnum = pgEnum("kyc_status", [
  "pending",
  "approved",
  "rejected",
  "escalated",
]);

export const riskTierEnum = pgEnum("risk_tier", ["low", "medium", "high"]);

export const kycCases = pgTable("kyc_cases", {
  id: uuid("id").defaultRandom().primaryKey(),
  customerName: text("customer_name").notNull(),
  customerEmail: text("customer_email").notNull(),
  status: kycStatusEnum("status").notNull().default("pending"),
  riskTier: riskTierEnum("risk_tier").notNull().default("low"),
  submittedDocs: jsonb("submitted_docs").notNull().default([]),
  assignedReviewerId: uuid("assigned_reviewer_id").references(() => users.id),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const refundStatusEnum = pgEnum("refund_status", [
  "pending",
  "approved",
  "denied",
]);

export const refunds = pgTable("refunds", {
  id: uuid("id").defaultRandom().primaryKey(),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  currency: text("currency").notNull().default("USD"),
  status: refundStatusEnum("status").notNull().default("pending"),
  customerName: text("customer_name").notNull(),
  reason: text("reason").notNull(),
  processedAt: timestamp("processed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const vendorStatusEnum = pgEnum("vendor_status", [
  "pending",
  "approved",
  "rejected",
]);

export const vendorCategoryEnum = pgEnum("vendor_category", [
  "software",
  "services",
  "hardware",
]);

export const vendors = pgTable("vendors", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  category: vendorCategoryEnum("category").notNull(),
  status: vendorStatusEnum("status").notNull().default("pending"),
  riskTier: riskTierEnum("risk_tier").notNull().default("low"),
  contactEmail: text("contact_email").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const featureFlags = pgTable("feature_flags", {
  id: uuid("id").defaultRandom().primaryKey(),
  key: text("key").notNull().unique(),
  description: text("description").notNull(),
  enabled: boolean("enabled").notNull().default(false),
  rolloutPct: integer("rollout_pct").notNull().default(0),
  environment: text("environment").notNull().default("production"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const assetTypeEnum = pgEnum("asset_type", [
  "laptop",
  "monitor",
  "peripheral",
  "other",
]);

export const assetStatusEnum = pgEnum("asset_status", [
  "available",
  "assigned",
  "retired",
]);

export const assets = pgTable("assets", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  type: assetTypeEnum("type").notNull().default("other"),
  status: assetStatusEnum("status").notNull().default("available"),
  assignedTo: text("assigned_to"),
  serialNumber: text("serial_number").notNull().unique(),
  purchaseDate: timestamp("purchase_date", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  actorId: uuid("actor_id").references(() => users.id),
  actorEmail: text("actor_email"),
  action: text("action").notNull(),
  entity: text("entity").notNull(),
  entityId: text("entity_id"),
  before: jsonb("before"),
  after: jsonb("after"),
  metadata: jsonb("metadata"),
  // clock_timestamp(), not now(): now() is fixed at transaction start, so a
  // transaction that begins early but commits after a concurrent mutation
  // would backdate its audit row and reverse the visible history.
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .default(sql`clock_timestamp()`),
});

export type User = typeof users.$inferSelect;
export type KycCase = typeof kycCases.$inferSelect;
export type Refund = typeof refunds.$inferSelect;
export type Vendor = typeof vendors.$inferSelect;
export type FeatureFlag = typeof featureFlags.$inferSelect;
export type Asset = typeof assets.$inferSelect;
export type AuditLog = typeof auditLogs.$inferSelect;
