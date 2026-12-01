import { Pool } from "pg";

const globalForDatabase = globalThis as typeof globalThis & { leadoraPool?: Pool };

const rawUrl = process.env.DATABASE_URL || "postgres://localhost:5432/leadora";
const isCloudDatabase = Boolean(
  process.env.DATABASE_URL &&
    !process.env.DATABASE_URL.includes("localhost") &&
    !process.env.DATABASE_URL.includes("127.0.0.1"),
);

// 1. Strip sslmode=require so pg's ssl: { rejectUnauthorized: false } isn't overridden
// 2. If using Supabase pooler on port 5432 (session mode, strict 15-conn limit), switch to 6543 (transaction mode)
let connectionString = isCloudDatabase
  ? rawUrl.replace(/([?&])sslmode=[^&]+(&|$)/, (_, p1, p2) => (p2 === "&" ? p1 : ""))
  : rawUrl;

if (connectionString.includes("pooler.supabase.com:5432")) {
  connectionString = connectionString.replace("pooler.supabase.com:5432", "pooler.supabase.com:6543");
}

export const pool =
  globalForDatabase.leadoraPool ??
  new Pool({
    connectionString,
    max: process.env.VERCEL ? 3 : 5,
    idleTimeoutMillis: 15_000,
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
