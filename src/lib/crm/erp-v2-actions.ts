"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { pool, query } from "@/lib/db";
import { getWorkspaceContext } from "./server";

/* -------------------------------------------------------------------------- */
/* 1. INVENTORY STOCK ADJUSTMENTS                                              */
/* -------------------------------------------------------------------------- */
export async function adjustInventoryStock(formData: FormData) {
  const { organization } = await getWorkspaceContext();

  const productId = String(formData.get("product_id") || "");
  const movementType = String(formData.get("movement_type") || "stock_in");
  const quantity = parseFloat(String(formData.get("quantity") || "0"));
  const reference = String(formData.get("reference") || "").trim() || null;
  const notes = String(formData.get("notes") || "").trim() || null;

  if (!productId) throw new Error("Product is required.");
  if (quantity <= 0) throw new Error("Quantity must be greater than 0.");

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const prodRes = await client.query<{ id: string; stock_qty: string }>(
      `SELECT id, stock_qty FROM public.products WHERE id = $1 AND organization_id = $2 FOR UPDATE`,
      [productId, organization.id],
    );
    if (!prodRes.rows.length) throw new Error("Product not found.");

    const currentStock = Number(prodRes.rows[0].stock_qty) || 0;
    let newStock = currentStock;

    if (movementType === "stock_in") {
      newStock = currentStock + quantity;
    } else if (movementType === "stock_out") {
      newStock = Math.max(0, currentStock - quantity);
    } else if (movementType === "adjustment") {
      newStock = quantity;
    }

    await client.query(
      `UPDATE public.products SET stock_qty = $1, updated_at = now() WHERE id = $2`,
      [newStock, productId],
    );

    await client.query(
      `INSERT INTO public.inventory_movements (organization_id, product_id, movement_type, quantity, reference, notes)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [organization.id, productId, movementType, quantity, reference, notes],
    );

    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }

  revalidatePath("/inventory");
  revalidatePath("/products");
}

/* -------------------------------------------------------------------------- */
/* 2. TRAVELS, TAXI BOOKINGS, MEDICAL APPOINTMENTS & SITE VISITS              */
/* -------------------------------------------------------------------------- */
export async function createBooking(formData: FormData) {
  const { organization } = await getWorkspaceContext();

  const bookingType = String(formData.get("booking_type") || "taxi");
  const customerName = String(formData.get("customer_name") || "").trim();
  const customerPhone = String(formData.get("customer_phone") || "").trim() || null;
  const customerEmail = String(formData.get("customer_email") || "").trim() || null;
  const pickupOrLocation = String(formData.get("pickup_or_location") || "").trim() || null;
  const dropoffOrDestination = String(formData.get("dropoff_or_destination") || "").trim() || null;
  const scheduledAt = String(formData.get("scheduled_at") || new Date().toISOString());
  const assignedResource = String(formData.get("assigned_resource") || "").trim() || null;
  const guestsOrPassengers = parseInt(String(formData.get("guests_or_passengers") || "1"), 10) || 1;
  const amount = parseFloat(String(formData.get("amount") || "0")) || 0;
  const notes = String(formData.get("notes") || "").trim() || null;

  if (!customerName) throw new Error("Customer name is required.");

  const countRes = await query<{ count: string }>(
    `SELECT count(*) FROM public.bookings WHERE organization_id = $1`,
    [organization.id],
  );
  const nextSeq = parseInt(countRes.rows[0].count, 10) + 1;
  const bookingNumber = `BK-${new Date().getFullYear()}-${String(nextSeq).padStart(4, "0")}`;

  await query(
    `INSERT INTO public.bookings (
       organization_id, booking_number, booking_type, customer_name, customer_phone, customer_email,
       pickup_or_location, dropoff_or_destination, scheduled_at, assigned_resource,
       guests_or_passengers, amount, status, notes
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'confirmed', $13)`,
    [
      organization.id,
      bookingNumber,
      bookingType,
      customerName,
      customerPhone,
      customerEmail,
      pickupOrLocation,
      dropoffOrDestination,
      scheduledAt,
      assignedResource,
      guestsOrPassengers,
      amount,
      notes,
    ],
  );

  revalidatePath("/bookings");
}

export async function updateBookingStatus(bookingId: string, status: string) {
  const { organization } = await getWorkspaceContext();
  await query(
    `UPDATE public.bookings SET status = $1, updated_at = now() WHERE id = $2 AND organization_id = $3`,
    [status, bookingId, organization.id],
  );
  revalidatePath("/bookings");
}

export async function convertBookingToInvoice(bookingId: string) {
  const { organization } = await getWorkspaceContext();

  const client = await pool.connect();
  let newInvoiceId = "";
  try {
    await client.query("BEGIN");

    const bkRes = await client.query(
      `SELECT * FROM public.bookings WHERE id = $1 AND organization_id = $2`,
      [bookingId, organization.id],
    );
    if (!bkRes.rows.length) throw new Error("Booking not found.");
    const bk = bkRes.rows[0];

    const countRes = await client.query<{ count: string }>(
      `SELECT count(*) FROM public.invoices WHERE organization_id = $1`,
      [organization.id],
    );
    const nextSeq = parseInt(countRes.rows[0].count, 10) + 1;
    const invoiceNumber = `${organization.invoice_prefix || "INV-"}${new Date().getFullYear()}-${String(nextSeq).padStart(3, "0")}`;

    const subtotal = Number(bk.amount) || 0;
    const taxRate = 5; // standard GST for travel/services or editable later
    const taxTotal = (subtotal * taxRate) / 100;
    const totalAmount = subtotal + taxTotal;

    const invRes = await client.query<{ id: string }>(
      `INSERT INTO public.invoices (
         organization_id, invoice_number, customer_name, customer_email, customer_phone,
         issue_date, due_date, status, currency, subtotal, tax_total, discount_total,
         total_amount, paid_amount, balance_amount, notes, terms, bank_details
       ) VALUES (
         $1, $2, $3, $4, $5, current_date, current_date + 7, 'unpaid', $6,
         $7, $8, 0, $9, 0, $9, $10, $11, $12
       ) RETURNING id`,
      [
        organization.id,
        invoiceNumber,
        bk.customer_name,
        bk.customer_email,
        bk.customer_phone,
        organization.currency || "INR",
        subtotal,
        taxTotal,
        totalAmount,
        `Generated from Booking ${bk.booking_number} (${bk.booking_type}): ${bk.pickup_or_location || ""} -> ${bk.dropoff_or_destination || ""}`,
        organization.invoice_terms,
        `Bank: ${organization.bank_name || "N/A"} | A/C: ${organization.bank_account_no || "N/A"} | IFSC: ${organization.bank_ifsc || "N/A"} | UPI: ${organization.bank_upi || "N/A"}`,
      ],
    );
    newInvoiceId = invRes.rows[0].id;

    await client.query(
      `INSERT INTO public.invoice_items (invoice_id, description, quantity, unit_price, tax_rate, discount_rate, amount)
       VALUES ($1, $2, 1, $3, $4, 0, $5)`,
      [
        newInvoiceId,
        `${bk.booking_type.replace("_", " ").toUpperCase()} (${bk.booking_number}) - ${bk.pickup_or_location || "Service"} ${bk.dropoff_or_destination ? "to " + bk.dropoff_or_destination : ""}`,
        subtotal,
        taxRate,
        totalAmount,
      ],
    );

    await client.query(`UPDATE public.bookings SET status = 'completed', updated_at = now() WHERE id = $1`, [bookingId]);
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }

  revalidatePath("/bookings");
  revalidatePath("/invoices");
  redirect(`/invoices/${newInvoiceId}`);
}

/* -------------------------------------------------------------------------- */
/* 3. E-COMMERCE ORDERS, SOFTWARE PROJECTS, INTERIOR EXECUTION, MEDICAL CARE  */
/* -------------------------------------------------------------------------- */
export async function createOrderProject(formData: FormData) {
  const { organization } = await getWorkspaceContext();

  const orderType = String(formData.get("order_type") || "ecommerce_order");
  const customerName = String(formData.get("customer_name") || "").trim();
  const customerPhone = String(formData.get("customer_phone") || "").trim() || null;
  const customerEmail = String(formData.get("customer_email") || "").trim() || null;
  const shippingAddress = String(formData.get("shipping_or_site_address") || "").trim() || null;
  const titleOrSummary = String(formData.get("title_or_summary") || "").trim();
  const totalAmount = parseFloat(String(formData.get("total_amount") || "0")) || 0;
  const dueDate = String(formData.get("due_or_delivery_date") || "") || null;
  const trackingOrMilestone = String(formData.get("tracking_or_milestone") || "").trim() || null;
  const notes = String(formData.get("notes") || "").trim() || null;

  if (!customerName || !titleOrSummary) {
    throw new Error("Customer name and Order/Project title are required.");
  }

  const countRes = await query<{ count: string }>(
    `SELECT count(*) FROM public.orders_projects WHERE organization_id = $1`,
    [organization.id],
  );
  const nextSeq = parseInt(countRes.rows[0].count, 10) + 1;
  const orderNumber = `ORD-${new Date().getFullYear()}-${String(nextSeq).padStart(4, "0")}`;

  await query(
    `INSERT INTO public.orders_projects (
       organization_id, order_number, order_type, customer_name, customer_phone, customer_email,
       shipping_or_site_address, title_or_summary, status, total_amount, due_or_delivery_date,
       tracking_or_milestone, notes
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pending', $9, $10, $11, $12)`,
    [
      organization.id,
      orderNumber,
      orderType,
      customerName,
      customerPhone,
      customerEmail,
      shippingAddress,
      titleOrSummary,
      totalAmount,
      dueDate,
      trackingOrMilestone,
      notes,
    ],
  );

  revalidatePath("/operations");
}

export async function updateOrderProjectStatus(orderId: string, status: string) {
  const { organization } = await getWorkspaceContext();
  await query(
    `UPDATE public.orders_projects SET status = $1, updated_at = now() WHERE id = $2 AND organization_id = $3`,
    [status, orderId, organization.id],
  );
  revalidatePath("/operations");
}

export async function convertOrderToInvoice(orderId: string) {
  const { organization } = await getWorkspaceContext();

  const client = await pool.connect();
  let newInvoiceId = "";
  try {
    await client.query("BEGIN");

    const ordRes = await client.query(
      `SELECT * FROM public.orders_projects WHERE id = $1 AND organization_id = $2`,
      [orderId, organization.id],
    );
    if (!ordRes.rows.length) throw new Error("Order/Project not found.");
    const ord = ordRes.rows[0];

    const countRes = await client.query<{ count: string }>(
      `SELECT count(*) FROM public.invoices WHERE organization_id = $1`,
      [organization.id],
    );
    const nextSeq = parseInt(countRes.rows[0].count, 10) + 1;
    const invoiceNumber = `${organization.invoice_prefix || "INV-"}${new Date().getFullYear()}-${String(nextSeq).padStart(3, "0")}`;

    const subtotal = Number(ord.total_amount) || 0;
    const taxRate = 18;
    const taxTotal = (subtotal * taxRate) / 100;
    const totalAmount = subtotal + taxTotal;

    const invRes = await client.query<{ id: string }>(
      `INSERT INTO public.invoices (
         organization_id, invoice_number, customer_name, customer_email, customer_phone,
         customer_address, issue_date, due_date, status, currency, subtotal, tax_total,
         discount_total, total_amount, paid_amount, balance_amount, notes, terms, bank_details
       ) VALUES (
         $1, $2, $3, $4, $5, $6, current_date, current_date + 15, 'unpaid', $7,
         $8, $9, 0, $10, 0, $10, $11, $12, $13
       ) RETURNING id`,
      [
        organization.id,
        invoiceNumber,
        ord.customer_name,
        ord.customer_email,
        ord.customer_phone,
        ord.shipping_or_site_address,
        organization.currency || "INR",
        subtotal,
        taxTotal,
        totalAmount,
        `Generated from ${ord.order_number}: ${ord.title_or_summary}`,
        organization.invoice_terms,
        `Bank: ${organization.bank_name || "N/A"} | A/C: ${organization.bank_account_no || "N/A"} | IFSC: ${organization.bank_ifsc || "N/A"} | UPI: ${organization.bank_upi || "N/A"}`,
      ],
    );
    newInvoiceId = invRes.rows[0].id;

    await client.query(
      `INSERT INTO public.invoice_items (invoice_id, description, quantity, unit_price, tax_rate, discount_rate, amount)
       VALUES ($1, $2, 1, $3, $4, 0, $5)`,
      [newInvoiceId, `${ord.title_or_summary} (${ord.order_number})`, subtotal, taxRate, totalAmount],
    );

    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }

  revalidatePath("/operations");
  revalidatePath("/invoices");
  redirect(`/invoices/${newInvoiceId}`);
}
