const { Pool } = require("pg");
require("dotenv").config({ path: ".env.local" });

const isLocal = !process.env.DATABASE_URL || process.env.DATABASE_URL.includes("localhost") || process.env.DATABASE_URL.includes("127.0.0.1");
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: isLocal ? false : { rejectUnauthorized: false },
});

async function migrateV2() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    console.log("🚀 Running Multi-Industry ERP v2 Migration (Inventory, Bookings, Orders/Projects)...");

    // 1. Add business_type to organizations
    await client.query(`
      ALTER TABLE public.organizations
        ADD COLUMN IF NOT EXISTS business_type text NOT NULL DEFAULT 'general';
    `);

    // 2. Extend products for Inventory & E-Commerce (Clothing/Electronics/Medical/Interiors)
    await client.query(`
      ALTER TABLE public.products
        ADD COLUMN IF NOT EXISTS stock_qty numeric(12, 2) NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS reorder_level numeric(12, 2) NOT NULL DEFAULT 5,
        ADD COLUMN IF NOT EXISTS brand text,
        ADD COLUMN IF NOT EXISTS variant_info text,
        ADD COLUMN IF NOT EXISTS barcode text;
    `);

    // 3. Inventory Movements ledger
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.inventory_movements (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
        product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
        movement_type text NOT NULL CHECK (movement_type IN ('stock_in', 'stock_out', 'adjustment')),
        quantity numeric(12, 2) NOT NULL,
        reference text,
        notes text,
        created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS idx_inv_mov_org ON public.inventory_movements(organization_id);
      CREATE INDEX IF NOT EXISTS idx_inv_mov_prod ON public.inventory_movements(product_id);
    `);

    // 4. Bookings (Taxi / Travels / Medical Appointments / Interior Site Visits)
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.bookings (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
        booking_number text NOT NULL,
        booking_type text NOT NULL DEFAULT 'taxi' CHECK (booking_type IN ('taxi', 'tour_package', 'medical_appointment', 'interior_site_visit', 'software_demo', 'other')),
        customer_name text NOT NULL,
        customer_phone text,
        customer_email text,
        pickup_or_location text,
        dropoff_or_destination text,
        scheduled_at timestamptz NOT NULL DEFAULT now(),
        assigned_resource text,
        guests_or_passengers integer NOT NULL DEFAULT 1,
        amount numeric(14, 2) NOT NULL DEFAULT 0,
        status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'in_progress', 'completed', 'cancelled')),
        notes text,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS idx_bookings_org ON public.bookings(organization_id);
      CREATE INDEX IF NOT EXISTS idx_bookings_status ON public.bookings(status);
    `);

    // 5. Orders & Projects (E-Commerce Orders, Software Projects, Interior Execution, Medical Care)
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.orders_projects (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
        order_number text NOT NULL,
        order_type text NOT NULL DEFAULT 'ecommerce_order' CHECK (order_type IN ('ecommerce_order', 'software_project', 'interior_project', 'medical_care', 'travel_package', 'service_order')),
        customer_name text NOT NULL,
        customer_phone text,
        customer_email text,
        shipping_or_site_address text,
        title_or_summary text NOT NULL,
        status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'in_progress', 'shipped', 'completed', 'cancelled')),
        total_amount numeric(14, 2) NOT NULL DEFAULT 0,
        due_or_delivery_date date,
        tracking_or_milestone text,
        notes text,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS idx_orders_projects_org ON public.orders_projects(organization_id);
      CREATE INDEX IF NOT EXISTS idx_orders_projects_status ON public.orders_projects(status);
    `);

    await client.query("COMMIT");
    console.log("✅ Multi-Industry ERP v2 schema migration completed!");
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("❌ Migration v2 failed:", err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

migrateV2();
