const { Pool } = require("pg");
require("dotenv").config({ path: ".env.local" });

const isLocal = !process.env.DATABASE_URL || process.env.DATABASE_URL.includes("localhost") || process.env.DATABASE_URL.includes("127.0.0.1");
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: isLocal ? false : { rejectUnauthorized: false },
});

async function migrateV3() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(`
      ALTER TABLE public.organizations
        ADD COLUMN IF NOT EXISTS logo_url text,
        ADD COLUMN IF NOT EXISTS authorized_signatory text DEFAULT 'Authorized Signatory';
    `);
    await client.query("COMMIT");
    console.log("✅ v3 Migration completed (logo_url, authorized_signatory added to organizations).");
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("❌ Migration v3 failed:", err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

migrateV3();
