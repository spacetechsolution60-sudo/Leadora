"use server";

import { revalidatePath } from "next/cache";
import { query } from "@/lib/db";
import { getWorkspaceContext, invalidateWorkspaceCache } from "./server";

export async function updateBusinessProfile(formData: FormData) {
  const { organization } = await getWorkspaceContext();

  const name = String(formData.get("name") || "").trim();
  const legalName = String(formData.get("legal_name") || "").trim() || name;
  const businessType = String(formData.get("business_type") || "general").trim();
  const email = String(formData.get("email") || "").trim() || null;
  const phone = String(formData.get("phone") || "").trim() || null;
  const website = String(formData.get("website") || "").trim() || null;
  const address = String(formData.get("address") || "").trim() || null;
  const taxId = String(formData.get("tax_id") || "").trim() || null;
  const currency = String(formData.get("currency") || "INR").trim();
  const currencySymbol = String(formData.get("currency_symbol") || "₹").trim();
  const bankName = String(formData.get("bank_name") || "").trim() || null;
  const bankAccountNo = String(formData.get("bank_account_no") || "").trim() || null;
  const bankIfsc = String(formData.get("bank_ifsc") || "").trim() || null;
  const bankUpi = String(formData.get("bank_upi") || "").trim() || null;
  const invoicePrefix = String(formData.get("invoice_prefix") || "INV-").trim();
  const quotePrefix = String(formData.get("quote_prefix") || "QT-").trim();
  const invoiceTerms = String(formData.get("invoice_terms") || "").trim() || null;
  const quoteTerms = String(formData.get("quote_terms") || "").trim() || null;
  const logoUrl = String(formData.get("logo_url") || "").trim() || null;
  const authorizedSignatory = String(formData.get("authorized_signatory") || "Authorized Signatory").trim();

  if (!name || name.length < 2) {
    throw new Error("Company name is required (at least 2 characters).");
  }

  await query(
    `UPDATE public.organizations
     SET 
       name = $1,
       legal_name = $2,
       business_type = $3,
       email = $4,
       phone = $5,
       website = $6,
       address = $7,
       tax_id = $8,
       currency = $9,
       currency_symbol = $10,
       bank_name = $11,
       bank_account_no = $12,
       bank_ifsc = $13,
       bank_upi = $14,
       invoice_prefix = $15,
       quote_prefix = $16,
       invoice_terms = $17,
       quote_terms = $18,
       logo_url = $19,
       authorized_signatory = $20,
       updated_at = now()
     WHERE id = $21`,
    [
      name,
      legalName,
      businessType,
      email,
      phone,
      website,
      address,
      taxId,
      currency,
      currencySymbol,
      bankName,
      bankAccountNo,
      bankIfsc,
      bankUpi,
      invoicePrefix,
      quotePrefix,
      invoiceTerms,
      quoteTerms,
      logoUrl,
      authorizedSignatory,
      organization.id,
    ],
  );

  invalidateWorkspaceCache();
  revalidatePath("/", "layout");
}

