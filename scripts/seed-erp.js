const { Pool } = require("pg");
require("dotenv").config({ path: ".env.local" });

const isLocal = !process.env.DATABASE_URL || process.env.DATABASE_URL.includes("localhost") || process.env.DATABASE_URL.includes("127.0.0.1");
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: isLocal ? false : { rejectUnauthorized: false },
});

async function seedERP() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    console.log("🌱 Seeding Fininvo ERP Catalog, Quotations, Invoices, Payments & Follow-ups...");

    // Get primary organization
    const orgRes = await client.query("SELECT id, name FROM public.organizations ORDER BY created_at ASC LIMIT 2");
    if (!orgRes.rows.length) {
      console.log("No organizations found! Skipping.");
      return;
    }
    const orgId = orgRes.rows[0].id;
    const org2Id = orgRes.rows[1]?.id || orgId;

    // Clean existing ERP data to avoid duplicates
    await client.query("DELETE FROM public.sales_followups WHERE organization_id = $1", [orgId]);
    await client.query("DELETE FROM public.invoice_payments WHERE organization_id = $1", [orgId]);
    await client.query("DELETE FROM public.invoice_items WHERE invoice_id IN (SELECT id FROM public.invoices WHERE organization_id = $1)", [orgId]);
    await client.query("DELETE FROM public.invoices WHERE organization_id = $1", [orgId]);
    await client.query("DELETE FROM public.quotation_items WHERE quotation_id IN (SELECT id FROM public.quotations WHERE organization_id = $1)", [orgId]);
    await client.query("DELETE FROM public.quotations WHERE organization_id = $1", [orgId]);
    await client.query("DELETE FROM public.products WHERE organization_id = $1", [orgId]);

    // 1. Seed Products / Services
    const products = [
      { name: "Enterprise Cloud ERP License", sku: "ERP-ENT-01", description: "Complete multi-tenant ERP platform license with unlimited ledger accounts and workflow engine", category: "Software", unit: "year", price: 150000, tax: 18 },
      { name: "CRM Professional Seat", sku: "CRM-PRO-01", description: "Full sales pipeline, WhatsApp outreach engine and contact management per user", category: "Software", unit: "seat/yr", price: 18000, tax: 18 },
      { name: "Implementation & Data Migration Service", sku: "SRV-IMPL-01", description: "Dedicated onboarding engineering hours, legacy data migration and system configuration", category: "Professional Services", unit: "project", price: 75000, tax: 18 },
      { name: "Custom API & Webhook Integration", sku: "SRV-API-02", description: "Custom REST API connector setup, ERP integration and third-party sync", category: "Professional Services", unit: "hour", price: 3500, tax: 18 },
      { name: "WhatsApp Business Outreach Suite", sku: "SRV-WA-01", description: "Pre-configured templates, direct wa.me messaging and automatic activity log tracker", category: "Addon", unit: "package", price: 25000, tax: 18 },
      { name: "24/7 Dedicated Support & SLA", sku: "SUP-SLA-01", description: "1-hour critical issue response SLA with dedicated technical account manager", category: "Support", unit: "month", price: 20000, tax: 18 }
    ];

    const prodMap = {};
    for (const p of products) {
      const pr = await client.query(`
        INSERT INTO public.products (organization_id, name, sku, description, category, unit, unit_price, tax_rate)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING id, name
      `, [orgId, p.name, p.sku, p.description, p.category, p.unit, p.price, p.tax]);
      prodMap[p.sku] = pr.rows[0].id;
    }

    // 2. Seed Quotations
    // Quote 1: Tata Consultancy Services
    const q1 = await client.query(`
      INSERT INTO public.quotations (
        organization_id, quote_number, customer_name, customer_email, customer_phone, customer_company,
        customer_address, customer_tax_id, issue_date, valid_until, status, currency,
        subtotal, tax_total, discount_total, total_amount, notes, terms
      ) VALUES (
        $1, 'QT-2026-001', 'Vikram Malhotra', 'vikram.m@tcs.com', '+91 98201 12345', 'Tata Consultancy Services',
        'TCS House, Raveline Street, Fort, Mumbai 400001', '27AAACT2727Q1ZW',
        current_date - 10, current_date + 20, 'accepted', 'INR',
        375000, 67500, 0, 442500,
        'Enterprise ERP package with multi-company module and dedicated cloud deployment.',
        'Payment terms: 50% advance on PO, 50% post implementation completion.'
      ) RETURNING id
    `, [orgId]);
    const q1Id = q1.rows[0].id;

    await client.query(`
      INSERT INTO public.quotation_items (quotation_id, product_id, description, quantity, unit_price, tax_rate, discount_rate, amount)
      VALUES 
        ($1, $2, 'Enterprise Cloud ERP License (Annual)', 2, 150000, 18, 0, 300000),
        ($1, $3, 'Implementation & Data Migration Service', 1, 75000, 18, 0, 75000)
    `, [q1Id, prodMap["ERP-ENT-01"], prodMap["SRV-IMPL-01"]]);

    // Quote 2: HDFC Bank Corporate
    const q2 = await client.query(`
      INSERT INTO public.quotations (
        organization_id, quote_number, customer_name, customer_email, customer_phone, customer_company,
        customer_address, customer_tax_id, issue_date, valid_until, status, currency,
        subtotal, tax_total, discount_total, total_amount, notes, terms
      ) VALUES (
        $1, 'QT-2026-002', 'Ananya Deshmukh', 'ananya.d@hdfcbank.com', '+91 98192 34567', 'HDFC Bank Corporate',
        'Senapati Bapat Marg, Lower Parel, Mumbai 400013', '27AAACH2702H1Z1',
        current_date - 3, current_date + 27, 'sent', 'INR',
        360000, 64800, 0, 424800,
        'Quote for 20 CRM seats for corporate sales team.',
        'Validity: 30 days from issue date.'
      ) RETURNING id
    `, [orgId]);
    const q2Id = q2.rows[0].id;

    await client.query(`
      INSERT INTO public.quotation_items (quotation_id, product_id, description, quantity, unit_price, tax_rate, discount_rate, amount)
      VALUES ($1, $2, 'CRM Professional Seat (Annual)', 20, 18000, 18, 0, 360000)
    `, [q2Id, prodMap["CRM-PRO-01"]]);

    // Quote 3: Infosys Digital
    const q3 = await client.query(`
      INSERT INTO public.quotations (
        organization_id, quote_number, customer_name, customer_email, customer_phone, customer_company,
        customer_address, customer_tax_id, issue_date, valid_until, status, currency,
        subtotal, tax_total, discount_total, total_amount, notes, terms
      ) VALUES (
        $1, 'QT-2026-003', 'Rohan Verma', 'rohan.verma@infosys.com', '+91 98450 56789', 'Infosys Digital',
        'Electronics City, Hosur Road, Bengaluru 560100', '29AAACI4747A1ZY',
        current_date - 1, current_date + 29, 'draft', 'INR',
        140000, 25200, 0, 165200,
        'Draft proposal for WhatsApp Business API setup and 40 integration hours.',
        'Standard commercial terms apply.'
      ) RETURNING id
    `, [orgId]);
    const q3Id = q3.rows[0].id;

    await client.query(`
      INSERT INTO public.quotation_items (quotation_id, product_id, description, quantity, unit_price, tax_rate, discount_rate, amount)
      VALUES 
        ($1, $2, 'WhatsApp Business Outreach Suite', 1, 25000, 18, 0, 25000),
        ($1, $3, 'Custom API & Webhook Integration (Hours)', 30, 3500, 18, 0, 105000),
        ($1, $4, '24/7 Dedicated Support & SLA (1 Month Trial)', 1, 10000, 18, 0, 10000)
    `, [q3Id, prodMap["SRV-WA-01"], prodMap["SRV-API-02"], prodMap["SUP-SLA-01"]]);

    // 3. Seed Invoices
    // Invoice 1: Converted from Quote 1 for TCS (Partially Paid)
    const inv1 = await client.query(`
      INSERT INTO public.invoices (
        organization_id, invoice_number, quotation_id, customer_name, customer_email, customer_phone,
        customer_company, customer_address, customer_tax_id, issue_date, due_date, status, currency,
        subtotal, tax_total, discount_total, total_amount, paid_amount, balance_amount, notes, terms
      ) VALUES (
        $1, 'INV-2026-001', $2, 'Vikram Malhotra', 'vikram.m@tcs.com', '+91 98201 12345',
        'Tata Consultancy Services', 'TCS House, Raveline Street, Fort, Mumbai 400001', '27AAACT2727Q1ZW',
        current_date - 8, current_date + 7, 'partial', 'INR',
        375000, 67500, 0, 442500, 200000, 242500,
        'Tax Invoice for Cloud ERP Implementation & Licenses. Advance of ₹2,00,000 received.',
        'Payment terms: Balance due within 15 days of invoice date.'
      ) RETURNING id
    `, [orgId, q1Id]);
    const inv1Id = inv1.rows[0].id;

    await client.query(`
      INSERT INTO public.invoice_items (invoice_id, product_id, description, quantity, unit_price, tax_rate, discount_rate, amount)
      VALUES 
        ($1, $2, 'Enterprise Cloud ERP License (Annual)', 2, 150000, 18, 0, 300000),
        ($1, $3, 'Implementation & Data Migration Service', 1, 75000, 18, 0, 75000)
    `, [inv1Id, prodMap["ERP-ENT-01"], prodMap["SRV-IMPL-01"]]);

    // Payment record for Inv 1
    await client.query(`
      INSERT INTO public.invoice_payments (organization_id, invoice_id, amount, payment_method, payment_date, reference_number, notes)
      VALUES ($1, $2, 200000, 'bank_transfer', current_date - 7, 'HDFCR5202604011234', '50% Advance received via RTGS')
    `, [orgId, inv1Id]);

    // Invoice 2: RetailHub India (Fully Paid)
    const inv2 = await client.query(`
      INSERT INTO public.invoices (
        organization_id, invoice_number, customer_name, customer_email, customer_phone,
        customer_company, customer_address, customer_tax_id, issue_date, due_date, status, currency,
        subtotal, tax_total, discount_total, total_amount, paid_amount, balance_amount, notes, terms
      ) VALUES (
        $1, 'INV-2026-002', 'Pooja Hegde', 'pooja@retailhub.in', '+91 97690 88990',
        'RetailHub Solutions Pvt Ltd', 'Plot 44, MIDC Industrial Area, Andheri East, Mumbai 400093', '27AABCR8899K1Z4',
        current_date - 15, current_date - 1, 'paid', 'INR',
        100000, 18000, 0, 118000, 118000, 0,
        'Annual CRM licenses and setup fee.',
        'Paid in full. Thank you for your business!'
      ) RETURNING id
    `, [orgId]);
    const inv2Id = inv2.rows[0].id;

    await client.query(`
      INSERT INTO public.invoice_items (invoice_id, product_id, description, quantity, unit_price, tax_rate, discount_rate, amount)
      VALUES 
        ($1, $2, 'CRM Professional Seat', 5, 18000, 18, 0, 90000),
        ($1, $3, 'WhatsApp Business Outreach Suite', 1, 10000, 18, 0, 10000)
    `, [inv2Id, prodMap["CRM-PRO-01"], prodMap["SRV-WA-01"]]);

    await client.query(`
      INSERT INTO public.invoice_payments (organization_id, invoice_id, amount, payment_method, payment_date, reference_number, notes)
      VALUES ($1, $2, 118000, 'upi', current_date - 2, 'UPI-REF-9988223311', 'Instant UPI payment via QR code')
    `, [orgId, inv2Id]);

    // Invoice 3: Pune Industrial Components (Overdue / Unpaid)
    const inv3 = await client.query(`
      INSERT INTO public.invoices (
        organization_id, invoice_number, customer_name, customer_email, customer_phone,
        customer_company, customer_address, customer_tax_id, issue_date, due_date, status, currency,
        subtotal, tax_total, discount_total, total_amount, paid_amount, balance_amount, notes, terms
      ) VALUES (
        $1, 'INV-2026-003', 'Rajesh Kulkarni', 'rkulkarni@puneind.com', '+91 99220 44556',
        'Pune Industrial Components Ltd', 'Bhosari Industrial Estate, Pune 411026, Maharashtra', '27AABCP1122D1Z9',
        current_date - 25, current_date - 5, 'overdue', 'INR',
        250000, 45000, 0, 295000, 0, 295000,
        'Supply chain & ERP initial rollout milestone.',
        'Payment was due 5 days ago. Immediate settlement requested.'
      ) RETURNING id
    `, [orgId]);
    const inv3Id = inv3.rows[0].id;

    await client.query(`
      INSERT INTO public.invoice_items (invoice_id, product_id, description, quantity, unit_price, tax_rate, discount_rate, amount)
      VALUES 
        ($1, $2, 'Enterprise Cloud ERP License', 1, 150000, 18, 0, 150000),
        ($1, $3, 'Implementation & Data Migration Service', 1, 75000, 18, 0, 75000),
        ($1, $4, 'WhatsApp Business Outreach Suite', 1, 25000, 18, 0, 25000)
    `, [inv3Id, prodMap["ERP-ENT-01"], prodMap["SRV-IMPL-01"], prodMap["SRV-WA-01"]]);

    // 4. Seed Sales Follow-ups
    await client.query(`
      INSERT INTO public.sales_followups (organization_id, title, entity_type, entity_id, contact_name, contact_phone, contact_email, due_date, status, priority, notes)
      VALUES 
        ($1, 'Payment Follow-up: Overdue Invoice INV-2026-003', 'invoice', $2, 'Rajesh Kulkarni', '+91 99220 44556', 'rkulkarni@puneind.com', current_date, 'pending', 'urgent', 'Send WhatsApp reminder for ₹2,95,000 overdue by 5 days'),
        ($1, 'Quotation Follow-up: QT-2026-002 (CRM Expansion)', 'quotation', $3, 'Ananya Deshmukh', '+91 98192 34567', 'ananya.d@hdfcbank.com', current_date, 'pending', 'high', 'Check if procurement committee approved quotation for ₹4,24,800'),
        ($1, 'Follow-up on balance payment for INV-2026-001', 'invoice', $4, 'Vikram Malhotra', '+91 98201 12345', 'vikram.m@tcs.com', current_date + 4, 'pending', 'normal', 'Milestone 2 balance ₹2,42,500 due next week')
    `, [orgId, inv3Id, q2Id, inv1Id]);

    await client.query("COMMIT");
    console.log("✅ Seeded Fininvo ERP data successfully!");
    console.log("- 6 Products / Price Book items");
    console.log("- 3 Quotations (Draft, Sent, Accepted)");
    console.log("- 3 Invoices (Paid, Partial, Overdue) with Payment records");
    console.log("- 3 Sales Follow-up actions with WhatsApp targets");
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("❌ Seed error:", err);
  } finally {
    client.release();
    await pool.end();
  }
}

seedERP();

