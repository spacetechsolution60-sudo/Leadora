"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { pool, query } from "@/lib/db";
import { getWorkspaceContext } from "./server";

export async function createProduct(formData: FormData) {
  const { organization } = await getWorkspaceContext();

  const name = String(formData.get("name") || "").trim();
  const sku = String(formData.get("sku") || "").trim() || null;
  const description = String(formData.get("description") || "").trim() || null;
  const category = String(formData.get("category") || "General").trim();
  const unit = String(formData.get("unit") || "unit").trim();
  const unitPrice = parseFloat(String(formData.get("unit_price") || "0")) || 0;
  const taxRate = parseFloat(String(formData.get("tax_rate") || "18")) || 0;
  const stockQty = parseFloat(String(formData.get("stock_qty") || "0")) || 0;
  const reorderLevel = parseFloat(String(formData.get("reorder_level") || "5")) || 0;
  const brand = String(formData.get("brand") || "").trim() || null;
  const variantInfo = String(formData.get("variant_info") || "").trim() || null;
  const barcode = String(formData.get("barcode") || "").trim() || null;

  if (!name) throw new Error("Product name is required.");

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const res = await client.query<{ id: string }>(
      `INSERT INTO public.products (
         organization_id, name, sku, description, category, unit, unit_price, tax_rate,
         stock_qty, reorder_level, brand, variant_info, barcode
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
       RETURNING id`,
      [
        organization.id,
        name,
        sku,
        description,
        category,
        unit,
        unitPrice,
        taxRate,
        stockQty,
        reorderLevel,
        brand,
        variantInfo,
        barcode,
      ],
    );

    if (stockQty > 0) {
      await client.query(
        `INSERT INTO public.inventory_movements (organization_id, product_id, movement_type, quantity, reference, notes)
         VALUES ($1, $2, 'stock_in', $3, 'OPENING-STOCK', 'Initial opening stock on item creation')`,
        [organization.id, res.rows[0].id, stockQty],
      );
    }

    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }

  revalidatePath("/products");
  revalidatePath("/inventory");
  redirect("/products");
}

export async function createQuotation(formData: FormData) {
  const { organization } = await getWorkspaceContext();

  const customerName = String(formData.get("customer_name") || "").trim();
  const customerEmail = String(formData.get("customer_email") || "").trim() || null;
  const customerPhone = String(formData.get("customer_phone") || "").trim() || null;
  const customerCompany = String(formData.get("customer_company") || "").trim() || null;
  const customerAddress = String(formData.get("customer_address") || "").trim() || null;
  const customerTaxId = String(formData.get("customer_tax_id") || "").trim() || null;
  const issueDate = String(formData.get("issue_date") || new Date().toISOString().split("T")[0]);
  const validUntil = String(formData.get("valid_until") || "");
  const notes = String(formData.get("notes") || "").trim() || null;
  const terms = String(formData.get("terms") || organization.quote_terms || "").trim() || null;

  // JSON items stringified from client form
  const rawItems = String(formData.get("items_json") || "[]");
  let items: Array<{
    description: string;
    quantity: number;
    unit_price: number;
    tax_rate: number;
    discount_rate: number;
    product_id?: string;
  }> = [];

  try {
    items = JSON.parse(rawItems);
  } catch {
    items = [];
  }

  if (!customerName) throw new Error("Customer name is required.");
  if (!items.length) throw new Error("At least one line item is required.");

  // Calculate totals
  let subtotal = 0;
  let taxTotal = 0;
  let discountTotal = 0;

  for (const item of items) {
    const qty = Number(item.quantity) || 1;
    const price = Number(item.unit_price) || 0;
    const taxRate = Number(item.tax_rate) || 0;
    const discountRate = Number(item.discount_rate) || 0;

    const baseAmount = qty * price;
    const discountAmount = (baseAmount * discountRate) / 100;
    const discountedAmount = baseAmount - discountAmount;
    const taxAmount = (discountedAmount * taxRate) / 100;

    subtotal += baseAmount;
    discountTotal += discountAmount;
    taxTotal += taxAmount;
  }

  const totalAmount = subtotal - discountTotal + taxTotal;

  // Generate sequential quote number: e.g. QT-2026-004
  const countRes = await query<{ count: string }>(
    `SELECT count(*) FROM public.quotations WHERE organization_id = $1`,
    [organization.id],
  );
  const nextSeq = parseInt(countRes.rows[0].count, 10) + 1;
  const quoteNumber = `${organization.quote_prefix || "QT-"}${new Date().getFullYear()}-${String(nextSeq).padStart(3, "0")}`;

  const client = await pool.connect();
  let quoteId = "";
  try {
    await client.query("BEGIN");
    const quoteRes = await client.query<{ id: string }>(
      `INSERT INTO public.quotations (
         organization_id, quote_number, customer_name, customer_email, customer_phone,
         customer_company, customer_address, customer_tax_id, issue_date, valid_until,
         status, currency, subtotal, tax_total, discount_total, total_amount, notes, terms
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'draft', $11, $12, $13, $14, $15, $16, $17)
       RETURNING id`,
      [
        organization.id,
        quoteNumber,
        customerName,
        customerEmail,
        customerPhone,
        customerCompany,
        customerAddress,
        customerTaxId,
        issueDate,
        validUntil || null,
        organization.currency || "INR",
        subtotal,
        taxTotal,
        discountTotal,
        totalAmount,
        notes,
        terms,
      ],
    );
    quoteId = quoteRes.rows[0].id;

    for (const item of items) {
      const qty = Number(item.quantity) || 1;
      const price = Number(item.unit_price) || 0;
      const taxRate = Number(item.tax_rate) || 0;
      const discountRate = Number(item.discount_rate) || 0;
      const lineAmount = qty * price * (1 - discountRate / 100) * (1 + taxRate / 100);

      await client.query(
        `INSERT INTO public.quotation_items (quotation_id, product_id, description, quantity, unit_price, tax_rate, discount_rate, amount)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [quoteId, item.product_id || null, item.description, qty, price, taxRate, discountRate, lineAmount],
      );
    }

    // Auto create follow-up reminder
    await client.query(
      `INSERT INTO public.sales_followups (organization_id, title, entity_type, entity_id, contact_name, contact_phone, contact_email, due_date, status, priority, notes)
       VALUES ($1, $2, 'quotation', $3, $4, $5, $6, current_date + 3, 'pending', 'normal', $7)`,
      [
        organization.id,
        `Follow-up on Quotation ${quoteNumber}`,
        quoteId,
        customerName,
        customerPhone,
        customerEmail,
        `Follow-up with client on quotation of ${organization.currency_symbol || "₹"}${totalAmount.toLocaleString()}`,
      ],
    );

    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }

  revalidatePath("/quotations");
  revalidatePath("/followups");
  redirect(`/quotations/${quoteId}`);
}

export async function convertQuotationToInvoice(quoteId: string) {
  const { organization } = await getWorkspaceContext();

  const client = await pool.connect();
  let newInvoiceId = "";
  try {
    await client.query("BEGIN");

    // Fetch quotation
    const quoteRes = await client.query(
      `SELECT * FROM public.quotations WHERE id = $1 AND organization_id = $2`,
      [quoteId, organization.id],
    );
    if (!quoteRes.rows.length) throw new Error("Quotation not found.");
    const quote = quoteRes.rows[0];

    // Fetch quote items
    const itemsRes = await client.query(
      `SELECT * FROM public.quotation_items WHERE quotation_id = $1`,
      [quoteId],
    );

    // Generate Invoice Number
    const countRes = await client.query<{ count: string }>(
      `SELECT count(*) FROM public.invoices WHERE organization_id = $1`,
      [organization.id],
    );
    const nextSeq = parseInt(countRes.rows[0].count, 10) + 1;
    const invoiceNumber = `${organization.invoice_prefix || "INV-"}${new Date().getFullYear()}-${String(nextSeq).padStart(3, "0")}`;

    // Insert Invoice
    const invRes = await client.query<{ id: string }>(
      `INSERT INTO public.invoices (
         organization_id, invoice_number, quotation_id, customer_name, customer_email,
         customer_phone, customer_company, customer_address, customer_tax_id,
         lead_id, contact_id, company_id, issue_date, due_date, status, currency,
         subtotal, tax_total, discount_total, total_amount, paid_amount, balance_amount,
         notes, terms, bank_details
       ) VALUES (
         $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, current_date, current_date + 15, 'unpaid', $13,
         $14, $15, $16, $17, 0, $17, $18, $19, $20
       ) RETURNING id`,
      [
        organization.id,
        invoiceNumber,
        quote.id,
        quote.customer_name,
        quote.customer_email,
        quote.customer_phone,
        quote.customer_company,
        quote.customer_address,
        quote.customer_tax_id,
        quote.lead_id,
        quote.contact_id,
        quote.company_id,
        quote.currency,
        quote.subtotal,
        quote.tax_total,
        quote.discount_total,
        quote.total_amount,
        `Converted from Quotation ${quote.quote_number}. ${quote.notes || ""}`,
        organization.invoice_terms || quote.terms,
        `Bank: ${organization.bank_name || "N/A"} | A/C: ${organization.bank_account_no || "N/A"} | IFSC: ${organization.bank_ifsc || "N/A"} | UPI: ${organization.bank_upi || "N/A"}`,
      ],
    );
    newInvoiceId = invRes.rows[0].id;

    // Copy line items
    for (const item of itemsRes.rows) {
      await client.query(
        `INSERT INTO public.invoice_items (invoice_id, product_id, description, quantity, unit_price, tax_rate, discount_rate, amount)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [newInvoiceId, item.product_id, item.description, item.quantity, item.unit_price, item.tax_rate, item.discount_rate, item.amount],
      );
    }

    // Update Quotation Status to 'converted'
    await client.query(
      `UPDATE public.quotations SET status = 'converted', updated_at = now() WHERE id = $1`,
      [quoteId],
    );

    // Create follow-up for the invoice
    await client.query(
      `INSERT INTO public.sales_followups (organization_id, title, entity_type, entity_id, contact_name, contact_phone, contact_email, due_date, status, priority, notes)
       VALUES ($1, $2, 'invoice', $3, $4, $5, $6, current_date + 7, 'pending', 'normal', $7)`,
      [
        organization.id,
        `Payment follow-up for ${invoiceNumber}`,
        newInvoiceId,
        quote.customer_name,
        quote.customer_phone,
        quote.customer_email,
        `Track payment clearance for invoice ${invoiceNumber} of ${organization.currency_symbol || "₹"}${quote.total_amount}`,
      ],
    );

    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }

  revalidatePath("/quotations");
  revalidatePath("/invoices");
  revalidatePath("/followups");
  redirect(`/invoices/${newInvoiceId}`);
}

export async function createInvoice(formData: FormData) {
  const { organization } = await getWorkspaceContext();

  const customerName = String(formData.get("customer_name") || "").trim();
  const customerEmail = String(formData.get("customer_email") || "").trim() || null;
  const customerPhone = String(formData.get("customer_phone") || "").trim() || null;
  const customerCompany = String(formData.get("customer_company") || "").trim() || null;
  const customerAddress = String(formData.get("customer_address") || "").trim() || null;
  const customerTaxId = String(formData.get("customer_tax_id") || "").trim() || null;
  const issueDate = String(formData.get("issue_date") || new Date().toISOString().split("T")[0]);
  const dueDate = String(formData.get("due_date") || "");
  const notes = String(formData.get("notes") || "").trim() || null;
  const terms = String(formData.get("terms") || organization.invoice_terms || "").trim() || null;

  const rawItems = String(formData.get("items_json") || "[]");
  let items: Array<{
    description: string;
    quantity: number;
    unit_price: number;
    tax_rate: number;
    discount_rate: number;
    product_id?: string;
  }> = [];

  try {
    items = JSON.parse(rawItems);
  } catch {
    items = [];
  }

  if (!customerName) throw new Error("Customer name is required.");
  if (!items.length) throw new Error("At least one line item is required.");

  let subtotal = 0;
  let taxTotal = 0;
  let discountTotal = 0;

  for (const item of items) {
    const qty = Number(item.quantity) || 1;
    const price = Number(item.unit_price) || 0;
    const taxRate = Number(item.tax_rate) || 0;
    const discountRate = Number(item.discount_rate) || 0;

    const baseAmount = qty * price;
    const discountAmount = (baseAmount * discountRate) / 100;
    const discountedAmount = baseAmount - discountAmount;
    const taxAmount = (discountedAmount * taxRate) / 100;

    subtotal += baseAmount;
    discountTotal += discountAmount;
    taxTotal += taxAmount;
  }

  const totalAmount = subtotal - discountTotal + taxTotal;

  const countRes = await query<{ count: string }>(
    `SELECT count(*) FROM public.invoices WHERE organization_id = $1`,
    [organization.id],
  );
  const nextSeq = parseInt(countRes.rows[0].count, 10) + 1;
  const invoiceNumber = `${organization.invoice_prefix || "INV-"}${new Date().getFullYear()}-${String(nextSeq).padStart(3, "0")}`;

  const bankDetails = `Bank: ${organization.bank_name || "N/A"} | A/C: ${organization.bank_account_no || "N/A"} | IFSC: ${organization.bank_ifsc || "N/A"} | UPI: ${organization.bank_upi || "N/A"}`;

  const client = await pool.connect();
  let invoiceId = "";
  try {
    await client.query("BEGIN");
    const invRes = await client.query<{ id: string }>(
      `INSERT INTO public.invoices (
         organization_id, invoice_number, customer_name, customer_email, customer_phone,
         customer_company, customer_address, customer_tax_id, issue_date, due_date,
         status, currency, subtotal, tax_total, discount_total, total_amount, paid_amount, balance_amount,
         notes, terms, bank_details
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'unpaid', $11, $12, $13, $14, $15, 0, $15, $16, $17, $18)
       RETURNING id`,
      [
        organization.id,
        invoiceNumber,
        customerName,
        customerEmail,
        customerPhone,
        customerCompany,
        customerAddress,
        customerTaxId,
        issueDate,
        dueDate || null,
        organization.currency || "INR",
        subtotal,
        taxTotal,
        discountTotal,
        totalAmount,
        notes,
        terms,
        bankDetails,
      ],
    );
    invoiceId = invRes.rows[0].id;

    for (const item of items) {
      const qty = Number(item.quantity) || 1;
      const price = Number(item.unit_price) || 0;
      const taxRate = Number(item.tax_rate) || 0;
      const discountRate = Number(item.discount_rate) || 0;
      const lineAmount = qty * price * (1 - discountRate / 100) * (1 + taxRate / 100);

      await client.query(
        `INSERT INTO public.invoice_items (invoice_id, product_id, description, quantity, unit_price, tax_rate, discount_rate, amount)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [invoiceId, item.product_id || null, item.description, qty, price, taxRate, discountRate, lineAmount],
      );
    }

    // Create payment follow-up
    await client.query(
      `INSERT INTO public.sales_followups (organization_id, title, entity_type, entity_id, contact_name, contact_phone, contact_email, due_date, status, priority, notes)
       VALUES ($1, $2, 'invoice', $3, $4, $5, $6, current_date + 7, 'pending', 'normal', $7)`,
      [
        organization.id,
        `Payment reminder for ${invoiceNumber}`,
        invoiceId,
        customerName,
        customerPhone,
        customerEmail,
        `Send WhatsApp reminder for invoice of ${organization.currency_symbol || "₹"}${totalAmount.toLocaleString()}`,
      ],
    );

    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }

  revalidatePath("/invoices");
  revalidatePath("/followups");
  redirect(`/invoices/${invoiceId}`);
}

export async function recordInvoicePayment(formData: FormData) {
  const { organization } = await getWorkspaceContext();

  const invoiceId = String(formData.get("invoice_id") || "");
  const amount = parseFloat(String(formData.get("amount") || "0"));
  const paymentMethod = String(formData.get("payment_method") || "bank_transfer");
  const referenceNumber = String(formData.get("reference_number") || "").trim() || null;
  const paymentDate = String(formData.get("payment_date") || new Date().toISOString().split("T")[0]);
  const notes = String(formData.get("notes") || "").trim() || null;

  if (!invoiceId) throw new Error("Invoice ID is required.");
  if (amount <= 0) throw new Error("Payment amount must be greater than 0.");

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // Fetch invoice
    const invRes = await client.query(
      `SELECT * FROM public.invoices WHERE id = $1 AND organization_id = $2 FOR UPDATE`,
      [invoiceId, organization.id],
    );
    if (!invRes.rows.length) throw new Error("Invoice not found.");
    const inv = invRes.rows[0];

    const newPaid = Number(inv.paid_amount) + amount;
    const newBalance = Math.max(0, Number(inv.total_amount) - newPaid);
    const newStatus = newBalance <= 0 ? "paid" : "partial";

    // Insert payment
    await client.query(
      `INSERT INTO public.invoice_payments (organization_id, invoice_id, amount, payment_method, payment_date, reference_number, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [organization.id, invoiceId, amount, paymentMethod, paymentDate, referenceNumber, notes],
    );

    // Update invoice
    await client.query(
      `UPDATE public.invoices
       SET paid_amount = $1, balance_amount = $2, status = $3, updated_at = now()
       WHERE id = $4`,
      [newPaid, newBalance, newStatus, invoiceId],
    );

    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }

  revalidatePath(`/invoices/${invoiceId}`);
  revalidatePath("/invoices");
  revalidatePath("/analytics");
}

export async function updateQuotationStatus(quoteId: string, status: string) {
  const { organization } = await getWorkspaceContext();
  await query(
    `UPDATE public.quotations SET status = $1, updated_at = now() WHERE id = $2 AND organization_id = $3`,
    [status, quoteId, organization.id],
  );
  revalidatePath(`/quotations/${quoteId}`);
  revalidatePath("/quotations");
}

export async function updateFollowupStatus(followupId: string, status: string) {
  const { organization } = await getWorkspaceContext();
  await query(
    `UPDATE public.sales_followups SET status = $1, updated_at = now() WHERE id = $2 AND organization_id = $3`,
    [status, followupId, organization.id],
  );
  revalidatePath("/followups");
}

export async function createFollowup(formData: FormData) {
  const { organization } = await getWorkspaceContext();

  const title = String(formData.get("title") || "").trim();
  const entityType = String(formData.get("entity_type") || "general");
  const contactName = String(formData.get("contact_name") || "").trim() || null;
  const contactPhone = String(formData.get("contact_phone") || "").trim() || null;
  const contactEmail = String(formData.get("contact_email") || "").trim() || null;
  const dueDate = String(formData.get("due_date") || new Date().toISOString().split("T")[0]);
  const priority = String(formData.get("priority") || "normal");
  const notes = String(formData.get("notes") || "").trim() || null;

  if (!title) throw new Error("Title is required.");

  await query(
    `INSERT INTO public.sales_followups (organization_id, title, entity_type, contact_name, contact_phone, contact_email, due_date, priority, notes)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [organization.id, title, entityType, contactName, contactPhone, contactEmail, dueDate, priority, notes],
  );

  revalidatePath("/followups");
}

