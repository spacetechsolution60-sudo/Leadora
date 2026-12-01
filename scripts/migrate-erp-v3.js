const { Pool } = require("pg");
require("dotenv").config({ path: ".env.local" });

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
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
