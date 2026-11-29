import { randomBytes } from "node:crypto";
import { parseArgs } from "node:util";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "./index";
import { users, auditLogs } from "./schema";

// Operator provisioning: creates the first admin for a real environment.
// Usage: pnpm db:create-admin --email ops@acme.com [--name "Ops Admin"]
async function main() {
  const { values } = parseArgs({
    options: { email: { type: "string" }, name: { type: "string" } },
  });
  const email = values.email?.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Usage: pnpm db:create-admin --email <email> [--name "<name>"]');
  }
  const name = values.name?.trim() || email;
  const password = randomBytes(18).toString("base64url");

  const created = await db.transaction(async (tx) => {
    const existing = await tx.select({ id: users.id }).from(users).where(eq(users.email, email));
    if (existing.length > 0) throw new Error(`User ${email} already exists; refusing to overwrite.`);
    const [user] = await tx
      .insert(users)
      // Cost 10 matches seeded users and the dummy hash sign-in compares
      // unknown emails against, so timing doesn't reveal provisioned accounts.
      .values({
        email,
        name,
        passwordHash: bcrypt.hashSync(password, 10),
        role: "admin",
        mustRotatePassword: true,
      })
      .returning();
    await tx.insert(auditLogs).values({
      actorId: null,
      actorEmail: "system:create-admin",
      action: "user.provisioned",
      entity: "user",
      entityId: user.id,
      before: null,
      after: { email: user.email, name: user.name, role: user.role },
    });
    return user;
  });

  console.log(`Created admin ${created.email}.`);
  console.log(`Initial password (shown once, store it securely): ${password}`);
  console.log("The account must set a new password at first sign-in; the initial password then stops working.");
  process.exit(0);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
