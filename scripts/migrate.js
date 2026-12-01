const fs = require("fs");
const path = require("path");
const { Pool } = require("pg");

// Load .env.local if present
try {
  const envPath = path.join(__dirname, "..", ".env.local");
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, "utf-8");
    for (const line of envContent.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx !== -1) {
        const key = trimmed.slice(0, eqIdx).trim();
        const value = trimmed.slice(eqIdx + 1).trim();
        if (!process.env[key]) {
          process.env[key] = value;
        }
      }
    }
  }
} catch (e) {
  // ignore
}

async function runMigration() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error("❌ ERROR: DATABASE_URL is not set in environment or .env.local.");
    console.error("Please add your PostgreSQL connection string from Voroa (https://app.getvoroa.com/project/2bed3055-b95d-4253-997d-6551e0b2bdf3) into .env.local:");
    console.error("DATABASE_URL=postgres://[user]:[password]@[host]:[port]/[database]\n");
    process.exit(1);
  }

  console.log("Connecting to PostgreSQL database...");
  const pool = new Pool({
    connectionString,
    ssl: connectionString.includes("localhost") ? false : { rejectUnauthorized: false },
  });

  try {
    const sqlPath = path.join(__dirname, "..", "database", "migrations", "001_initial.sql");
    const sql = fs.readFileSync(sqlPath, "utf-8");

    console.log("Applying Leadora CRM & Better Auth schema migrations...");
    await pool.query(sql);

    console.log("✅ Success! All database tables, indexes, and triggers were created successfully.");
  } catch (err) {
    console.error("❌ Migration failed:", err.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

runMigration();

