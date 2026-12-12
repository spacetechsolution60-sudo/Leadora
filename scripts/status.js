const { Pool } = require("pg");
require("dotenv").config({ path: ".env.local" });

async function check() {
  const isLocal = !process.env.DATABASE_URL || process.env.DATABASE_URL.includes("localhost") || process.env.DATABASE_URL.includes("127.0.0.1");
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: isLocal ? false : { rejectUnauthorized: false },
  });

  try {
    const users = await pool.query('SELECT count(*)::int as c FROM public."user"');
    const orgs = await pool.query('SELECT count(*)::int as c FROM public.organizations');
    const leads = await pool.query('SELECT count(*)::int as c FROM public.leads');
    const contacts = await pool.query('SELECT count(*)::int as c FROM public.contacts');
    const companies = await pool.query('SELECT count(*)::int as c FROM public.companies');
    const tasks = await pool.query('SELECT count(*)::int as c FROM public.tasks');
    const products = await pool.query('SELECT count(*)::int as c FROM public.products');
    const quotations = await pool.query('SELECT count(*)::int as c FROM public.quotations');
    const invoices = await pool.query('SELECT count(*)::int as c FROM public.invoices');
    const followups = await pool.query('SELECT count(*)::int as c FROM public.sales_followups');

    console.log("STATUS CHECK ON SUPABASE DATABASE:");
    console.log(`- Users: ${users.rows[0].c}`);
    console.log(`- Workspaces / Companies: ${orgs.rows[0].c}`);
    console.log(`- Leads: ${leads.rows[0].c}`);
    console.log(`- Contacts: ${contacts.rows[0].c}`);
    console.log(`- Corporate Accounts: ${companies.rows[0].c}`);
    console.log(`- Tasks: ${tasks.rows[0].c}`);
    console.log(`- Products: ${products.rows[0].c}`);
    console.log(`- Quotations: ${quotations.rows[0].c}`);
    console.log(`- Invoices: ${invoices.rows[0].c}`);
    console.log(`- Follow-ups: ${followups.rows[0].c}`);
  } finally {
    await pool.end();
  }
}

check();
