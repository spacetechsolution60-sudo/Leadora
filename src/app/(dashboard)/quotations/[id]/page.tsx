import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  FileText,
  Receipt,
  CheckCircle2,
  Clock,
  XCircle,
  Share2,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { query } from "@/lib/db";
import { getWorkspaceContext } from "@/lib/crm/server";
import { convertQuotationToInvoice, updateQuotationStatus } from "@/lib/crm/invoice-actions";
import {
  InvoicePrintButton,
  WhatsAppShareButton,
  OfficialEmailButton,
  CopyOfficialTextButton,
} from "@/components/crm/InvoicePrintButton";
import type { Quotation, QuotationItem } from "@/lib/crm/types";

export const dynamic = "force-dynamic";

export default async function QuotationDetailPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const { organization } = await getWorkspaceContext();

  const [quoteRes, itemsRes] = await Promise.all([
    query<Quotation>(
      `SELECT * FROM public.quotations WHERE id = $1 AND organization_id = $2`,
      [params.id, organization.id],
    ),
    query<QuotationItem>(
      `SELECT * FROM public.quotation_items WHERE quotation_id = $1 ORDER BY created_at ASC`,
      [params.id],
    ),
  ]);

  if (!quoteRes.rows.length) notFound();

  const quote = quoteRes.rows[0];
  const items = itemsRes.rows;
  const sym = organization.currency_symbol || "₹";

  const statusColors: Record<string, string> = {
    accepted: "bg-emerald-100 text-emerald-800 border-emerald-200",
    converted: "bg-blue-100 text-blue-800 border-blue-200",
    sent: "bg-indigo-100 text-indigo-800 border-indigo-200",
    draft: "bg-slate-100 text-slate-700 border-slate-200",
    declined: "bg-red-100 text-red-800 border-red-200",
  };

  const whatsappMessage = `Hello ${quote.customer_name},\n\nPlease find the Quotation #${quote.quote_number} from ${organization.name}.\n\nTotal Estimated Amount: ${sym}${Number(quote.total_amount).toLocaleString()}\nValid Until: ${quote.valid_until ? new Date(quote.valid_until).toLocaleDateString() : "30 days"}\n\nPlease review and let us know your confirmation to proceed. We look forward to working with you!`;

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      {/* Top Header / Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 print:hidden">
        <div className="flex items-center gap-3">
          <Link
            href="/quotations"
            className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 transition"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              Quotation {quote.quote_number}
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider ${
                  statusColors[quote.status] || "bg-slate-100 text-slate-700"
                }`}
              >
                {quote.status === "converted" ? "Converted to Invoice" : quote.status}
              </span>
            </h1>
            <p className="text-xs text-slate-500">
              Created {new Date(quote.issue_date).toLocaleDateString()} · Valid until{" "}
              {new Date(quote.valid_until).toLocaleDateString()}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {quote.status !== "converted" && (
            <form action={convertQuotationToInvoice.bind(null, quote.id)}>
              <Button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold flex items-center gap-1.5 text-xs shadow-sm"
              >
                <Receipt className="h-3.5 w-3.5" />
                Convert to Invoice
              </Button>
            </form>
          )}

          {quote.status === "draft" && (
            <form action={updateQuotationStatus.bind(null, quote.id, "sent")}>
              <Button
                type="submit"
                variant="outline"
                size="sm"
                className="text-xs text-indigo-700 border-indigo-200 hover:bg-indigo-50"
              >
                Mark Sent
              </Button>
            </form>
          )}

          {quote.status !== "accepted" && quote.status !== "converted" && (
            <form action={updateQuotationStatus.bind(null, quote.id, "accepted")}>
              <Button
                type="submit"
                variant="outline"
                size="sm"
                className="text-xs text-emerald-700 border-emerald-300 hover:bg-emerald-50"
              >
                <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                Mark Accepted
              </Button>
            </form>
          )}

          <OfficialEmailButton
            toEmail={quote.customer_email}
            subject={`Official Quotation #${quote.quote_number} from ${organization.legal_name || organization.name}`}
            body={whatsappMessage}
            label="Send Email"
          />

          <WhatsAppShareButton
            phone={quote.customer_phone}
            message={whatsappMessage}
            label="WhatsApp"
          />

          <CopyOfficialTextButton text={whatsappMessage} label="Copy" />

          <InvoicePrintButton label="Print / Official PDF" />
        </div>
      </div>

      {/* Main Printable Proposal Canvas */}
      <div className="rounded-2xl border border-white/70 bg-white/90 backdrop-blur-md p-8 sm:p-10 shadow-md print:border-none print:bg-white print:shadow-none print:p-0">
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
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">Official Sales Quotation / Estimate</span>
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

          <div className="text-left sm:text-right bg-indigo-50/50 sm:bg-transparent p-4 sm:p-0 rounded-xl w-full sm:w-auto">
            <p className="font-mono text-2xl font-bold text-indigo-900">{quote.quote_number}</p>
            <div className="mt-2 space-y-1 text-xs text-slate-600">
              <p>
                <span className="text-slate-400">Date:</span>{" "}
                <span className="font-medium text-slate-800">{new Date(quote.issue_date).toLocaleDateString()}</span>
              </p>
              <p>
                <span className="text-slate-400">Valid Until:</span>{" "}
                <span className="font-medium text-slate-800">{new Date(quote.valid_until).toLocaleDateString()}</span>
              </p>
              <p>
                <span className="text-slate-400">Status:</span>{" "}
                <span className="font-semibold uppercase tracking-wider text-slate-900">{quote.status}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Client Section */}
        <div className="mt-6 border-b border-slate-200 pb-6">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Prepared For (Client):</span>
          <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <p className="text-base font-bold text-slate-900">{quote.customer_name}</p>
              {quote.customer_company && (
                <p className="font-medium text-slate-700 text-sm mt-0.5">{quote.customer_company}</p>
              )}
              {quote.customer_address && (
                <p className="text-slate-500 mt-1 whitespace-pre-line">{quote.customer_address}</p>
              )}
            </div>
            <div className="space-y-1 text-slate-600 sm:text-right">
              {quote.customer_tax_id && (
                <p className="font-mono">
                  <span className="text-slate-400">Client GSTIN / Tax ID:</span> {quote.customer_tax_id}
                </p>
              )}
              {quote.customer_email && (
                <p>
                  <span className="text-slate-400">Email:</span> {quote.customer_email}
                </p>
              )}
              {quote.customer_phone && (
                <p>
                  <span className="text-slate-400">Phone:</span> {quote.customer_phone}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Line Items Table */}
        <div className="mt-6">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b-2 border-indigo-950 text-indigo-950 font-bold uppercase tracking-wider">
                <th className="py-2.5 w-1/2">Scope / Item Description</th>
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

        {/* Financial Summary */}
        <div className="mt-6 flex flex-col sm:flex-row justify-between items-start gap-6 border-t border-slate-200 pt-6">
          <div className="w-full sm:max-w-md space-y-2 text-xs">
            {quote.notes && (
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Scope Remarks & Deliverables:
                </span>
                <p className="text-slate-600 leading-relaxed">{quote.notes}</p>
              </div>
            )}
            {quote.terms && (
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Terms & Conditions:
                </span>
                <p className="text-slate-500 leading-relaxed text-[11px]">{quote.terms}</p>
              </div>
            )}
          </div>

          <div className="w-full sm:w-80 space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal:</span>
              <span className="font-mono font-medium">{sym}{Number(quote.subtotal).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </div>
            {Number(quote.discount_total) > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount:</span>
                <span className="font-mono font-medium">-{sym}{Number(quote.discount_total).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>Tax (GST/VAT Total):</span>
              <span className="font-mono font-medium">{sym}{Number(quote.tax_total).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="border-t-2 border-indigo-950 pt-2 flex justify-between items-center text-sm font-black text-slate-900">
              <span>Total Quoted Amount:</span>
              <span className="text-lg font-mono text-indigo-700">{sym}{Number(quote.total_amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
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
      </div>
    </div>
  );
}

