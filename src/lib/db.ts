import { Pool } from "pg";

const globalForDatabase = globalThis as typeof globalThis & { leadoraPool?: Pool };

const connectionString = process.env.DATABASE_URL || "postgres://localhost:5432/leadora";
const isCloudDatabase = Boolean(
  process.env.DATABASE_URL &&
    !process.env.DATABASE_URL.includes("localhost") &&
    !process.env.DATABASE_URL.includes("127.0.0.1"),
);

export const pool =
  globalForDatabase.leadoraPool ??
  new Pool({
    connectionString,
    max: 20,
    idleTimeoutMillis: 60_000,
    connectionTimeoutMillis: 10_000,
    keepAlive: true,
    ssl: isCloudDatabase ? { rejectUnauthorized: false } : undefined,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDatabase.leadoraPool = pool;
}

export async function query<T extends import("pg").QueryResultRow = import("pg").QueryResultRow>(
  text: string,
  values: unknown[] = [],
) {
  if (!process.env.DATABASE_URL || process.env.DATABASE_URL.includes("YOUR_PASSWORD")) {
    throw new Error("DATABASE_URL is not configured. Please add your database password in .env.local.");
  }
  return pool.query<T>(text, values);
}
