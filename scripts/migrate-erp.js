const { Pool } = require("pg");
require("dotenv").config({ path: ".env.local" });

const isLocal = !process.env.DATABASE_URL || process.env.DATABASE_URL.includes("localhost") || process.env.DATABASE_URL.includes("127.0.0.1");
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: isLocal ? false : { rejectUnauthorized: false },
});

async function migrate() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    console.log("🚀 Running Fininvo ERP & Billing Schema Migration...");

    // 1. Add Business Profile fields to organizations
    await client.query(`
      ALTER TABLE public.organizations
        ADD COLUMN IF NOT EXISTS legal_name text,
        ADD COLUMN IF NOT EXISTS email text,
        ADD COLUMN IF NOT EXISTS phone text,
        ADD COLUMN IF NOT EXISTS website text,
        ADD COLUMN IF NOT EXISTS address text,
        ADD COLUMN IF NOT EXISTS tax_id text,
        ADD COLUMN IF NOT EXISTS currency text DEFAULT 'INR',
        ADD COLUMN IF NOT EXISTS currency_symbol text DEFAULT '₹',
        ADD COLUMN IF NOT EXISTS bank_name text,
        ADD COLUMN IF NOT EXISTS bank_account_no text,
        ADD COLUMN IF NOT EXISTS bank_ifsc text,
        ADD COLUMN IF NOT EXISTS bank_upi text,
        ADD COLUMN IF NOT EXISTS invoice_prefix text DEFAULT 'INV-',
        ADD COLUMN IF NOT EXISTS quote_prefix text DEFAULT 'QT-',
        ADD COLUMN IF NOT EXISTS invoice_terms text DEFAULT 'Payment is due within 15 days of invoice date. Late payments may attract 1.5% interest per month.',
        ADD COLUMN IF NOT EXISTS quote_terms text DEFAULT 'This quotation is valid for 30 days. Prices are inclusive of applicable taxes unless specified.';
    `);

    // 2. Products / Services catalog table
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.products (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id uuid NOT null REFERENCES public.organizations(id) ON DELETE CASCADE,
        name text NOT NULL,
        sku text,
        description text,
        category text DEFAULT 'General',
        unit text DEFAULT 'unit',
        unit_price numeric(14, 2) NOT NULL DEFAULT 0,
        tax_rate numeric(5, 2) NOT NULL DEFAULT 18.00,
        is_active boolean NOT NULL DEFAULT true,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS idx_products_org ON public.products(organization_id);
    `);

    // 3. Quotations table
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.quotations (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id uuid NOT null REFERENCES public.organizations(id) ON DELETE CASCADE,
        quote_number text NOT NULL,
        customer_name text NOT NULL,
        customer_email text,
        customer_phone text,
        customer_company text,
        customer_address text,
        customer_tax_id text,
        lead_id uuid REFERENCES public.leads(id) ON DELETE SET NULL,
        contact_id uuid REFERENCES public.contacts(id) ON DELETE SET NULL,
        company_id uuid REFERENCES public.companies(id) ON DELETE SET NULL,
        issue_date date NOT NULL DEFAULT current_date,
        valid_until date NOT NULL DEFAULT (current_date + interval '30 days'),
        status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'accepted', 'declined', 'converted')),
        currency text NOT NULL DEFAULT 'INR',
        subtotal numeric(14, 2) NOT NULL DEFAULT 0,
        tax_total numeric(14, 2) NOT NULL DEFAULT 0,
        discount_total numeric(14, 2) NOT NULL DEFAULT 0,
        total_amount numeric(14, 2) NOT NULL DEFAULT 0,
        notes text,
        terms text,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS idx_quotations_org ON public.quotations(organization_id);
      CREATE INDEX IF NOT EXISTS idx_quotations_status ON public.quotations(status);
    `);

    // 4. Quotation Items table
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.quotation_items (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        quotation_id uuid NOT null REFERENCES public.quotations(id) ON DELETE CASCADE,
        product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
        description text NOT NULL,
        quantity numeric(10, 2) NOT NULL DEFAULT 1,
        unit_price numeric(14, 2) NOT NULL DEFAULT 0,
        tax_rate numeric(5, 2) NOT NULL DEFAULT 0,
        discount_rate numeric(5, 2) NOT NULL DEFAULT 0,
        amount numeric(14, 2) NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS idx_quote_items_quote ON public.quotation_items(quotation_id);
    `);

    // 5. Invoices table
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.invoices (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id uuid NOT null REFERENCES public.organizations(id) ON DELETE CASCADE,
        invoice_number text NOT NULL,
        quotation_id uuid REFERENCES public.quotations(id) ON DELETE SET NULL,
        customer_name text NOT NULL,
        customer_email text,
        customer_phone text,
        customer_company text,
        customer_address text,
        customer_tax_id text,
        lead_id uuid REFERENCES public.leads(id) ON DELETE SET NULL,
        contact_id uuid REFERENCES public.contacts(id) ON DELETE SET NULL,
        company_id uuid REFERENCES public.companies(id) ON DELETE SET NULL,
        issue_date date NOT NULL DEFAULT current_date,
        due_date date NOT NULL DEFAULT (current_date + interval '15 days'),
        status text NOT NULL DEFAULT 'unpaid' CHECK (status IN ('draft', 'unpaid', 'partial', 'paid', 'overdue', 'cancelled')),
        currency text NOT NULL DEFAULT 'INR',
        subtotal numeric(14, 2) NOT NULL DEFAULT 0,
        tax_total numeric(14, 2) NOT NULL DEFAULT 0,
        discount_total numeric(14, 2) NOT NULL DEFAULT 0,
        total_amount numeric(14, 2) NOT NULL DEFAULT 0,
        paid_amount numeric(14, 2) NOT NULL DEFAULT 0,
        balance_amount numeric(14, 2) NOT NULL DEFAULT 0,
        notes text,
        terms text,
        bank_details text,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS idx_invoices_org ON public.invoices(organization_id);
      CREATE INDEX IF NOT EXISTS idx_invoices_status ON public.invoices(status);
    `);

    // 6. Invoice Items table
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.invoice_items (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        invoice_id uuid NOT null REFERENCES public.invoices(id) ON DELETE CASCADE,
        product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
        description text NOT NULL,
        quantity numeric(10, 2) NOT NULL DEFAULT 1,
        unit_price numeric(14, 2) NOT NULL DEFAULT 0,
        tax_rate numeric(5, 2) NOT NULL DEFAULT 0,
        discount_rate numeric(5, 2) NOT NULL DEFAULT 0,
        amount numeric(14, 2) NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS idx_invoice_items_inv ON public.invoice_items(invoice_id);
    `);

    // 7. Invoice Payments table
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.invoice_payments (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id uuid NOT null REFERENCES public.organizations(id) ON DELETE CASCADE,
        invoice_id uuid NOT null REFERENCES public.invoices(id) ON DELETE CASCADE,
        amount numeric(14, 2) NOT NULL,
        payment_method text NOT NULL DEFAULT 'bank_transfer' CHECK (payment_method IN ('upi', 'bank_transfer', 'cash', 'credit_card', 'cheque', 'other')),
        payment_date date NOT NULL DEFAULT current_date,
        reference_number text,
        notes text,
        created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS idx_payments_invoice ON public.invoice_payments(invoice_id);
    `);

    // 8. Sales Follow-ups table
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.sales_followups (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id uuid NOT null REFERENCES public.organizations(id) ON DELETE CASCADE,
        title text NOT NULL,
        entity_type text NOT NULL CHECK (entity_type IN ('lead', 'quotation', 'invoice', 'general')),
        entity_id uuid,
        contact_name text,
        contact_phone text,
        contact_email text,
        due_date date NOT NULL DEFAULT current_date,
        status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'cancelled')),
        priority text NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
        notes text,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS idx_followups_org ON public.sales_followups(organization_id);
      CREATE INDEX IF NOT EXISTS idx_followups_due ON public.sales_followups(due_date);
    `);

    // Update organizations with realistic business profiles
    await client.query(`
      UPDATE public.organizations
      SET 
        legal_name = COALESCE(legal_name, name),
        email = COALESCE(email, 'billing@leadora.in'),
        phone = COALESCE(phone, '+91 22 4589 1200'),
        website = COALESCE(website, 'https://leadora.in'),
        address = COALESCE(address, 'Tower B, 7th Floor, Mindspace IT Park, Airoli, Navi Mumbai 400708, Maharashtra, India'),
        tax_id = COALESCE(tax_id, '27AABCL1234F1Z5'),
        bank_name = COALESCE(bank_name, 'HDFC Bank Ltd'),
        bank_account_no = COALESCE(bank_account_no, '50200088991122'),
        bank_ifsc = COALESCE(bank_ifsc, 'HDFC0000240'),
        bank_upi = COALESCE(bank_upi, 'leadora@hdfcbank')
      WHERE legal_name IS NULL;
    `);

    await client.query("COMMIT");
    console.log("✅ Fininvo ERP & Invoicing tables migrated successfully!");
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("❌ Migration error:", err);
  } finally {
    client.release();
    await pool.end();
  }
}

migrate();

