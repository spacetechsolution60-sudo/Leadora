import { pool } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const hasDatabaseUrl = Boolean(process.env.DATABASE_URL);
  const hasAuthSecret = Boolean(process.env.BETTER_AUTH_SECRET);
  try {
    const start = Date.now();
    await pool.query("SELECT 1");
    return Response.json({
      ok: true,
      db: "connected",
      latencyMs: Date.now() - start,
      env: { hasDatabaseUrl, hasAuthSecret },
    });
  } catch (err) {
    return Response.json(
      {
        ok: false,
        db: "error",
        error: err instanceof Error ? err.message : "Database connection failed",
        env: { hasDatabaseUrl, hasAuthSecret },
      },
      { status: 500 },
    );
  }
}
