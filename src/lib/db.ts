import { Pool } from "pg";

const globalForDatabase = globalThis as typeof globalThis & { leadoraPool?: Pool };

const rawUrl = process.env.DATABASE_URL || "postgres://localhost:5432/leadora";
const isCloudDatabase = Boolean(
  process.env.DATABASE_URL &&
    !process.env.DATABASE_URL.includes("localhost") &&
    !process.env.DATABASE_URL.includes("127.0.0.1"),
);

// Strip sslmode=require from connection string for cloud DBs so pg's ssl: { rejectUnauthorized: false }
// isn't overridden by pg-connection-string's strict verify-full alias.
const connectionString = isCloudDatabase
  ? rawUrl.replace(/([?&])sslmode=[^&]+(&|$)/, (_, p1, p2) => (p2 === "&" ? p1 : ""))
  : rawUrl;

export const pool =
  globalForDatabase.leadoraPool ??
  new Pool({
    connectionString,
    max: process.env.VERCEL ? 10 : 20,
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
    throw new Error("DATABASE_URL is not configured. Please add your database password in .env.local or Vercel Environment Variables.");
  }
  return pool.query<T>(text, values);
}
