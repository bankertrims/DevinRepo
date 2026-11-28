import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const url =
  process.env.DATABASE_URL ??
  "postgres://postgres:postgres@localhost:5432/devinrepo";

const client = postgres(url);
export const db = drizzle(client, { schema });
export { schema };
export * from "./schema";
