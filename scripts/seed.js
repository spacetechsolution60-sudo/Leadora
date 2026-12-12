const { Pool } = require("pg");
const { hashPassword } = require("better-auth/crypto");
const crypto = require("crypto");
require("dotenv").config({ path: ".env.local" });

async function seed() {
  const isLocal = !process.env.DATABASE_URL || process.env.DATABASE_URL.includes("localhost") || process.env.DATABASE_URL.includes("127.0.0.1");
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: isLocal ? false : { rejectUnauthorized: false },
  });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    console.log("🌱 Seeding realistic Privyr-style CRM & ERP data into Voroa database...");

    // Clean old demo data if needed
    await client.query("DELETE FROM public.activities");
    await client.query("DELETE FROM public.tasks");
    await client.query("DELETE FROM public.leads");
    await client.query("DELETE FROM public.contacts");
    await client.query("DELETE FROM public.companies");
    await client.query("DELETE FROM public.workspace_members");
    await client.query("DELETE FROM public.organizations");

    // 1. Create Workspace 1: Leadora Solutions Pvt Ltd
    const org1Res = await client.query(
      `INSERT INTO public.organizations (name)
       VALUES ('Leadora Solutions Pvt Ltd')
       RETURNING id`
    );
    const org1Id = org1Res.rows[0].id;

    // 2. Create Workspace 2: Apex Global Enterprises (for multi-company switching test!)
    const org2Res = await client.query(
      `INSERT INTO public.organizations (name)
       VALUES ('Apex Global Enterprises')
       RETURNING id`
    );
    const org2Id = org2Res.rows[0].id;

    // 3. Companies for Org 1
    const comp1 = await client.query(
      `INSERT INTO public.companies (organization_id, name, website, industry, phone, email, address)
       VALUES ($1, 'Tata Consultancy Services', 'https://tcs.com', 'Technology & IT Services', '+91 22 6778 9999', 'contact@tcs.com', 'TCS House, Raveline Street, Fort, Mumbai')
       RETURNING id`,
      [org1Id]
    );
    const comp2 = await client.query(
      `INSERT INTO public.companies (organization_id, name, website, industry, phone, email, address)
       VALUES ($1, 'HDFC Bank Corporate', 'https://hdfcbank.com', 'Banking & Financial Services', '+91 22 2856 9000', 'corporate@hdfcbank.com', 'Senapati Bapat Marg, Lower Parel, Mumbai')
       RETURNING id`,
      [org1Id]
    );
    const comp3 = await client.query(
      `INSERT INTO public.companies (organization_id, name, website, industry, phone, email, address)
       VALUES ($1, 'Infosys Digital', 'https://infosys.com', 'Enterprise Software', '+91 80 2852 0261', 'business@infosys.com', 'Electronics City, Hosur Road, Bengaluru')
       RETURNING id`,
      [org1Id]
    );

    // 4. Contacts for Org 1 with realistic phone numbers for WhatsApp testing
    const con1 = await client.query(
      `INSERT INTO public.contacts (organization_id, company_id, first_name, last_name, email, phone, title)
       VALUES ($1, $2, 'Vikram', 'Malhotra', 'vikram.m@tcs.com', '+91 98201 12345', 'VP of Digital Transformation')
       RETURNING id`,
      [org1Id, comp1.rows[0].id]
    );
    const con2 = await client.query(
      `INSERT INTO public.contacts (organization_id, company_id, first_name, last_name, email, phone, title)
       VALUES ($1, $2, 'Ananya', 'Deshmukh', 'ananya.d@hdfcbank.com', '+91 98192 34567', 'Head of Corporate Sales')
       RETURNING id`,
      [org1Id, comp2.rows[0].id]
    );
    const con3 = await client.query(
      `INSERT INTO public.contacts (organization_id, company_id, first_name, last_name, email, phone, title)
       VALUES ($1, $2, 'Rohan', 'Verma', 'rohan.verma@infosys.com', '+91 98450 56789', 'Director of Cloud Procurement')
       RETURNING id`,
      [org1Id, comp3.rows[0].id]
    );

    // 5. Leads across all 7 stages
    const leads = [
      {
        name: "Vikram Malhotra - Cloud ERP Migration",
        email: "vikram.m@tcs.com",
        phone: "+91 98201 12345",
        source: "WhatsApp Direct",
        service: "Enterprise Cloud ERP",
        status: "new",
        score: 85,
        value: 1250000,
        company_id: comp1.rows[0].id,
        contact_id: con1.rows[0].id,
        notes: "Inquired about multi-tenant ERP rollout across 5 business units.",
      },
      {
        name: "Ananya Deshmukh - CRM License Expansion",
        email: "ananya.d@hdfcbank.com",
        phone: "+91 98192 34567",
        source: "LinkedIn Inbound",
        service: "CRM Team Licenses (50 seats)",
        status: "contacted",
        score: 70,
        value: 450000,
        company_id: comp2.rows[0].id,
        contact_id: con2.rows[0].id,
        notes: "Held intro call on Monday. Looking to replace legacy Salesforce licenses.",
      },
      {
        name: "Rohan Verma - Global SaaS Platform",
        email: "rohan.verma@infosys.com",
        phone: "+91 98450 56789",
        source: "Referral Partner",
        service: "Custom Enterprise Portal",
        status: "qualified",
        score: 90,
        value: 2800000,
        company_id: comp3.rows[0].id,
        contact_id: con3.rows[0].id,
        notes: "Budget approved by CFO. Technical review in progress.",
      },
      {
        name: "Pooja Hegde - Retail POS Integration",
        email: "pooja@retailhub.in",
        phone: "+91 97690 88990",
        source: "Website Webhook",
        service: "Omnichannel POS & CRM",
        status: "proposal",
        score: 75,
        value: 650000,
        company_id: null,
        contact_id: null,
        notes: "Proposal draft v2 shared. Awaiting procurement signature.",
      },
      {
        name: "Rajesh Kulkarni - Manufacturing ERP",
        email: "rkulkarni@puneind.com",
        phone: "+91 99220 44556",
        source: "Google Search Ads",
        service: "Supply Chain & ERP",
        status: "negotiation",
        score: 95,
        value: 3500000,
        company_id: null,
        contact_id: null,
        notes: "Contract terms finalized. Final SLA clauses under legal review.",
      },
      {
        name: "Karan Johar - Annual AMC Contract",
        email: "karan@dharmaenterprises.com",
        phone: "+91 98210 77665",
        source: "Existing Client Renewal",
        service: "Enterprise Platinum AMC",
        status: "won",
        score: 100,
        value: 1800000,
        company_id: null,
        contact_id: null,
        notes: "Annual renewal signed and payment received. Won deal!",
      },
      {
        name: "Suresh Pillai - Basic Tier Inquiry",
        email: "spillai@cochinbiz.com",
        phone: "+91 94470 11223",
        source: "Cold Outreach",
        service: "Starter CRM Plan",
        status: "lost",
        score: 15,
        value: 75000,
        company_id: null,
        contact_id: null,
        notes: "Chose free open-source solution due to lack of budget.",
      },
    ];

    for (const ld of leads) {
      const ins = await client.query(
        `INSERT INTO public.leads (organization_id, company_id, contact_id, name, email, phone, source, service, status, score, value, notes)
         VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7, $8, $9, $10, $11, $12)
         RETURNING id`,
        [org1Id, ld.company_id, ld.contact_id, ld.name, ld.email, ld.phone, ld.source, ld.service, ld.status, ld.score, ld.value, ld.notes]
      );

      // Add sample activity timeline
      await client.query(
        `INSERT INTO public.activities (organization_id, lead_id, activity_type, body)
         VALUES ($1, $2, 'note', $3)`,
        [org1Id, ins.rows[0].id, `Initial requirement: ${ld.notes}`]
      );
    }

    // 6. Tasks & Follow-up reminders
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    await client.query(
      `INSERT INTO public.tasks (organization_id, title, description, priority, status, due_at)
       VALUES 
       ($1, 'Send Proposal Revision to Vikram Malhotra', 'Update pricing sheet with 3-year multi-company discount', 'urgent', 'open', $2),
       ($1, 'Call Ananya Deshmukh regarding POS Integration', 'Clarify API authentication requirements for HDFC gateway', 'high', 'open', $3),
       ($1, 'Quarterly Pipeline Forecast Review', 'Review high-value deals with sales management team', 'normal', 'open', $2)`,
      [org1Id, tomorrow.toISOString(), yesterday.toISOString()]
    );

    // 7. Company for Org 2 (Apex)
    await client.query(
      `INSERT INTO public.companies (organization_id, name, website, industry, phone, email, address)
       VALUES ($1, 'Apex Real Estate Ventures', 'https://apexrealestate.in', 'Real Estate & Properties', '+91 11 4151 7777', 'sales@apexrealestate.in', 'Barakhamba Road, Connaught Place, New Delhi')`,
      [org2Id]
    );

    // 8. Create or ensure demo users
    const hashedPassword = await hashPassword("Password123!");
    const demoUsers = [
      { id: "usr_admin_01", name: "Leadora Admin", email: "admin@leadora.com" },
      { id: "usr_sales_01", name: "Sales Executive", email: "demo@leadora.com" },
    ];

    for (const du of demoUsers) {
      await client.query(
        `INSERT INTO public."user" (id, name, email, "emailVerified", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, true, now(), now())
         ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name`,
        [du.id, du.name, du.email]
      );

      const userRow = await client.query('SELECT id FROM public."user" WHERE email = $1', [du.email]);
      const currentUserId = userRow.rows[0].id;

      // Upsert credential account for password login
      await client.query(
        `INSERT INTO public.account (id, "accountId", "providerId", "userId", password, "createdAt", "updatedAt")
         VALUES ($1, $2, 'credential', $3, $4, now(), now())
         ON CONFLICT (id) DO UPDATE SET password = EXCLUDED.password`,
        [`acc_${du.id}`, currentUserId, currentUserId, hashedPassword]
      );

      // Link to both organizations
      await client.query(
        `INSERT INTO public.workspace_members (organization_id, user_id, role)
         VALUES ($1, $2, 'owner'), ($3, $2, 'admin')
         ON CONFLICT (organization_id, user_id) DO NOTHING`,
        [org1Id, currentUserId, org2Id]
      );
    }

    // Link any other existing users
    const existingUsers = await client.query('SELECT id FROM public."user"');
    for (const u of existingUsers.rows) {
      await client.query(
        `INSERT INTO public.workspace_members (organization_id, user_id, role)
         VALUES ($1, $2, 'owner'), ($3, $2, 'owner')
         ON CONFLICT (organization_id, user_id) DO NOTHING`,
        [org1Id, u.id, org2Id]
      );
    }

    await client.query("COMMIT");
    console.log("✅ Seed completed successfully!");
    console.log(`- Created Workspace 1: 'Leadora Solutions Pvt Ltd' (${org1Id})`);
    console.log(`- Created Workspace 2: 'Apex Global Enterprises' (${org2Id})`);
    console.log("- Populated 4 Corporate Companies, 3 Contacts with WhatsApp numbers, 7 Leads across all pipeline stages, and follow-up tasks!");
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("❌ Seed failed:", err.message);
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
