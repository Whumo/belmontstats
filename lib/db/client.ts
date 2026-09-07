import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@/schema";

if (!process.env.DATABASE_URL) {
  // DES-029 fail fast: an app that can't reach its database has no
  // business serving traffic.
  throw new Error("DATABASE_URL environment variable is required");
}

const queryClient = postgres(process.env.DATABASE_URL);

export const db = drizzle(queryClient, { schema });
