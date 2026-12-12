const { Pool } = require("pg");
require("dotenv").config({ path: ".env.local" });

const isLocal = !process.env.DATABASE_URL || process.env.DATABASE_URL.includes("localhost") || process.env.DATABASE_URL.includes("127.0.0.1");
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: isLocal ? false : { rejectUnauthorized: false },
});

async function resetClean() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    console.log("🧹 Cleaning all dummy data and removing all companies except Spacetec Solution...");

    // Find Spacetec organization
    const spacetecRes = await client.query(
      `SELECT id, name FROM public.organizations WHERE name ILIKE '%spacetec%' LIMIT 1`
    );

    let spacetecId;
    if (spacetecRes.rows.length > 0) {
      spacetecId = spacetecRes.rows[0].id;
      await client.query(
        `UPDATE public.organizations
         SET name = 'Spacetec Solution', legal_name = 'Spacetec Solution', business_type = 'software'
         WHERE id = $1`,
        [spacetecId]
      );
      // Delete all other organizations (cascades to their members, leads, invoices, etc.)
      await client.query(`DELETE FROM public.organizations WHERE id != $1`, [spacetecId]);
    } else {
      // Create Spacetec Solution if not found
      const ins = await client.query(
        `INSERT INTO public.organizations (name, legal_name, business_type)
         VALUES ('Spacetec Solution', 'Spacetec Solution', 'software')
         RETURNING id`
      );
      spacetecId = ins.rows[0].id;
    }

    // Clear all transactional/dummy data inside Spacetec Solution as well so it starts clean from scratch
    await client.query(`DELETE FROM public.audit_logs`);
    await client.query(`DELETE FROM public.activities`);
    await client.query(`DELETE FROM public.sales_followups`);
    await client.query(`DELETE FROM public.invoice_payments`);
    await client.query(`DELETE FROM public.invoice_items`);
    await client.query(`DELETE FROM public.invoices`);
    await client.query(`DELETE FROM public.quotation_items`);
    await client.query(`DELETE FROM public.quotations`);
    await client.query(`DELETE FROM public.inventory_movements`);
    await client.query(`DELETE FROM public.products`);
    await client.query(`DELETE FROM public.bookings`);
    await client.query(`DELETE FROM public.orders_projects`);
    await client.query(`DELETE FROM public.tasks`);
    await client.query(`DELETE FROM public.leads`);
    await client.query(`DELETE FROM public.contacts`);
    await client.query(`DELETE FROM public.companies`);
    await client.query(`DELETE FROM public.workspace_invitations`);

    // Remove demo sales user
    await client.query(`DELETE FROM public."user" WHERE email = 'demo@leadora.com'`);

    await client.query("COMMIT");
    console.log(`✅ Database cleaned! Only 'Spacetec Solution' (${spacetecId}) remains, with zero dummy data.`);
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("❌ Reset failed:", err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

resetClean();
