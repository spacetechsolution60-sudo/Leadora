import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Receipt,
  Building2,
  Calendar,
  CreditCard,
  Share2,
  CheckCircle2,
  AlertCircle,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { query } from "@/lib/db";
import { getWorkspaceContext } from "@/lib/crm/server";
import { RecordPaymentModal } from "@/components/crm/RecordPaymentModal";
import {
  InvoicePrintButton,
  WhatsAppShareButton,
  OfficialEmailButton,
  CopyOfficialTextButton,
} from "@/components/crm/InvoicePrintButton";
import type { Invoice, InvoiceItem, InvoicePayment } from "@/lib/crm/types";

export const dynamic = "force-dynamic";

export default async function InvoiceDetailPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const { organization } = await getWorkspaceContext();

  const [invRes, itemsRes, paymentsRes] = await Promise.all([
    query<Invoice>(
      `SELECT * FROM public.invoices WHERE id = $1 AND organization_id = $2`,
      [params.id, organization.id],
    ),
    query<InvoiceItem>(
      `SELECT * FROM public.invoice_items WHERE invoice_id = $1 ORDER BY created_at ASC`,
      [params.id],
    ),
    query<InvoicePayment>(
      `SELECT * FROM public.invoice_payments WHERE invoice_id = $1 ORDER BY payment_date DESC, created_at DESC`,
      [params.id],
    ),
  ]);

  if (!invRes.rows.length) notFound();

  const invoice = invRes.rows[0];
  const items = itemsRes.rows;
  const payments = paymentsRes.rows;

  const sym = organization.currency_symbol || "₹";

  const statusColors: Record<string, string> = {
    paid: "bg-emerald-100 text-emerald-800 border-emerald-200",
    partial: "bg-amber-100 text-amber-800 border-amber-200",
    unpaid: "bg-blue-100 text-blue-800 border-blue-200",
    overdue: "bg-red-100 text-red-800 border-red-200",
    draft: "bg-slate-100 text-slate-700 border-slate-200",
  };

  const whatsappMessage = `Hello ${invoice.customer_name},\n\nHere is your Tax Invoice #${invoice.invoice_number} from ${organization.name}.\n\nTotal Amount: ${sym}${Number(invoice.total_amount).toLocaleString()}\nBalance Due: ${sym}${Number(invoice.balance_amount).toLocaleString()}\nDue Date: ${invoice.due_date ? new Date(invoice.due_date).toLocaleDateString() : "Immediate"}\n\nPayment Details:\nBank: ${organization.bank_name || "N/A"}\nA/C: ${organization.bank_account_no || "N/A"}\nIFSC: ${organization.bank_ifsc || "N/A"}\nUPI ID: ${organization.bank_upi || "N/A"}\n\nPlease let us know once payment is initiated. Thank you!`;

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      {/* Top Header / Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 print:hidden">
        <div className="flex items-center gap-3">
          <Link
            href="/invoices"
            className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 transition"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              Invoice {invoice.invoice_number}
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider ${
                  statusColors[invoice.status] || "bg-slate-100 text-slate-700"
                }`}
              >
                {invoice.status}
              </span>
            </h1>
            <p className="text-xs text-slate-500">
              Issued on {new Date(invoice.issue_date).toLocaleDateString()} · Due on{" "}
              {new Date(invoice.due_date).toLocaleDateString()}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {Number(invoice.balance_amount) > 0 && (
            <RecordPaymentModal
              invoiceId={invoice.id}
              invoiceNumber={invoice.invoice_number}
              customerName={invoice.customer_name}
              balanceAmount={Number(invoice.balance_amount)}
              currencySymbol={sym}
            />
          )}

          <OfficialEmailButton
            toEmail={invoice.customer_email}
            subject={`Official Tax Invoice #${invoice.invoice_number} from ${organization.legal_name || organization.name}`}
            body={whatsappMessage}
            label="Send Email"
          />

          <WhatsAppShareButton
            phone={invoice.customer_phone}
            message={whatsappMessage}
            label="WhatsApp"
          />

          <CopyOfficialTextButton text={whatsappMessage} label="Copy" />

          <InvoicePrintButton label="Print / Official PDF" />
        </div>
      </div>

      {/* Main Printable Fininvo Tax Invoice Canvas */}
      <div className="rounded-2xl border border-white/70 bg-white/90 backdrop-blur-md p-8 sm:p-10 shadow-md print:border-none print:bg-white print:shadow-none print:p-0">
        {/* Invoice Top Band */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-6 border-b border-slate-200 pb-8">
          <div className="flex items-start gap-4">
            {organization.logo_url && (
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
                <img
                  src={organization.logo_url}
                  alt={`${organization.name} Logo`}
                  className="h-full w-full object-contain"
                />
              </div>
            )}
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600">Official Tax Invoice</span>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight mt-0.5">{organization.legal_name || organization.name}</h2>
              {organization.tax_id && (
                <p className="text-xs text-slate-600 mt-1 font-mono">
                  <strong>GSTIN / Tax ID:</strong> {organization.tax_id}
                </p>
              )}
              <p className="text-xs text-slate-500 max-w-sm mt-1 whitespace-pre-line leading-relaxed">
                {organization.address || "Business Address not configured. Update under Company Settings."}
              </p>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 mt-2">
                {organization.email && <span>Email: {organization.email}</span>}
                {organization.phone && <span>Phone: {organization.phone}</span>}
                {organization.website && <span>Web: {organization.website}</span>}
              </div>
            </div>
          </div>

          <div className="text-left sm:text-right bg-slate-50 sm:bg-transparent p-4 sm:p-0 rounded-xl w-full sm:w-auto">
            <p className="font-mono text-2xl font-bold text-slate-900">{invoice.invoice_number}</p>
            <div className="mt-2 space-y-1 text-xs text-slate-600">
              <p>
                <span className="text-slate-400">Issue Date:</span>{" "}
                <span className="font-medium text-slate-800">{new Date(invoice.issue_date).toLocaleDateString()}</span>
              </p>
              <p>
                <span className="text-slate-400">Due Date:</span>{" "}
                <span className="font-medium text-slate-800">{new Date(invoice.due_date).toLocaleDateString()}</span>
              </p>
              <p>
                <span className="text-slate-400">Payment Status:</span>{" "}
                <span className="font-semibold uppercase tracking-wider text-slate-900">{invoice.status}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Bill To Section */}
        <div className="mt-6 border-b border-slate-200 pb-6">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Billed To (Client):</span>
          <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <p className="text-base font-bold text-slate-900">{invoice.customer_name}</p>
              {invoice.customer_company && (
                <p className="font-medium text-slate-700 text-sm mt-0.5">{invoice.customer_company}</p>
              )}
              {invoice.customer_address && (
                <p className="text-slate-500 mt-1 whitespace-pre-line">{invoice.customer_address}</p>
              )}
            </div>
            <div className="space-y-1 text-slate-600 sm:text-right">
              {invoice.customer_tax_id && (
                <p className="font-mono">
                  <span className="text-slate-400">Client GSTIN / Tax ID:</span> {invoice.customer_tax_id}
                </p>
              )}
              {invoice.customer_email && (
                <p>
                  <span className="text-slate-400">Email:</span> {invoice.customer_email}
                </p>
              )}
              {invoice.customer_phone && (
                <p>
                  <span className="text-slate-400">Phone:</span> {invoice.customer_phone}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Itemized Table */}
        <div className="mt-6">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b-2 border-slate-900 text-slate-900 font-bold uppercase tracking-wider">
                <th className="py-2.5 w-1/2">Item Description</th>
                <th className="py-2.5 text-center w-16">Qty</th>
                <th className="py-2.5 text-right w-24">Price ({sym})</th>
                <th className="py-2.5 text-center w-16">Tax</th>
                <th className="py-2.5 text-right w-28">Amount ({sym})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((it) => (
                <tr key={it.id} className="py-2">
                  <td className="py-3 font-medium text-slate-800 pr-4">
                    {it.description}
                  </td>
                  <td className="py-3 text-center text-slate-600 font-mono">
                    {Number(it.quantity)}
                  </td>
                  <td className="py-3 text-right text-slate-600 font-mono">
                    {Number(it.unit_price).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 text-center text-slate-500 font-mono">
                    {Number(it.tax_rate)}%
                  </td>
                  <td className="py-3 text-right font-mono font-bold text-slate-900">
                    {Number(it.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Summary Totals */}
        <div className="mt-6 flex flex-col sm:flex-row justify-between items-start gap-6 border-t border-slate-200 pt-6">
          {/* Bank Credentials on Invoice */}
          <div className="w-full sm:max-w-md rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs space-y-1.5">
            <span className="font-bold uppercase tracking-wider text-slate-500 text-[10px] block mb-1">
              Bank & Receiving Payment Information:
            </span>
            <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-slate-700">
              <div>
                <span className="text-slate-400 block text-[11px]">Bank Name:</span>
                <span className="font-semibold">{organization.bank_name || "HDFC Bank Ltd"}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Account Number:</span>
                <span className="font-mono font-semibold">{organization.bank_account_no || "50200088991122"}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">IFSC Code:</span>
                <span className="font-mono font-semibold">{organization.bank_ifsc || "HDFC0000240"}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">UPI ID:</span>
                <span className="font-semibold text-blue-700">{organization.bank_upi || "leadora@hdfcbank"}</span>
              </div>
            </div>
            {invoice.terms && (
              <p className="mt-3 text-[11px] text-slate-500 border-t border-slate-200 pt-2">
                <strong>Terms:</strong> {invoice.terms}
              </p>
            )}
          </div>

          {/* Amount Breakdown */}
          <div className="w-full sm:w-80 space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal:</span>
              <span className="font-mono font-medium">{sym}{Number(invoice.subtotal).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </div>
            {Number(invoice.discount_total) > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount:</span>
                <span className="font-mono font-medium">-{sym}{Number(invoice.discount_total).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>Tax (GST/VAT Total):</span>
              <span className="font-mono font-medium">{sym}{Number(invoice.tax_total).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="border-t-2 border-slate-900 pt-2 flex justify-between items-center text-sm font-black text-slate-900">
              <span>Total Invoice Amount:</span>
              <span className="text-base font-mono">{sym}{Number(invoice.total_amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="flex justify-between text-emerald-700 pt-1">
              <span>Amount Paid:</span>
              <span className="font-mono font-semibold">-{sym}{Number(invoice.paid_amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="border-t border-slate-200 pt-2 flex justify-between items-center text-base font-black text-red-600 bg-red-50 p-2.5 rounded-lg">
              <span>Balance Remaining Due:</span>
              <span className="font-mono">{sym}{Number(invoice.balance_amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </div>

            {/* Official Signatory */}
            <div className="pt-8 text-right">
              <p className="text-[11px] font-semibold text-slate-600">
                For {organization.legal_name || organization.name}
              </p>
              <div className="mt-8 border-t border-slate-300 pt-1 inline-block min-w-44">
                <p className="text-xs font-bold text-slate-800">
                  {organization.authorized_signatory || "Authorized Signatory"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Invoice Payments History */}
        {payments.length > 0 && (
          <div className="mt-8 border-t border-slate-200 pt-6 print:hidden">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-3 flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Recorded Payments History ({payments.length})
            </h3>
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase">
                  <tr>
                    <th className="py-2 px-3">Date</th>
                    <th className="py-2 px-3">Method</th>
                    <th className="py-2 px-3">Reference / Transaction ID</th>
                    <th className="py-2 px-3 text-right">Amount Received</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.map((p) => (
                    <tr key={p.id} className="py-1.5">
                      <td className="py-2 px-3 font-mono">{new Date(p.payment_date).toLocaleDateString()}</td>
                      <td className="py-2 px-3 uppercase font-semibold text-slate-700">{p.payment_method.replace("_", " ")}</td>
                      <td className="py-2 px-3 font-mono text-slate-600">{p.reference_number || "—"}</td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-emerald-700">
                        +{sym}{Number(p.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

