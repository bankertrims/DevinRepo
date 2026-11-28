import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

// Same env source as the seed/create-admin scripts, so push and seed target one DB.
const envFile = "../../apps/web/.env.local";
if (!process.env.DATABASE_URL && existsSync(envFile)) process.loadEnvFile(envFile);
if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL is not set. Copy .env.example to apps/web/.env.local (local dev) or export DATABASE_URL.",
  );
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/schema/index.ts",
  out: "./drizzle",
  dbCredentials: {
    url: process.env.DATABASE_URL,
  },
});
