import Link from "next/link";
import { Plus, FileText, Search, ArrowUpRight, CheckCircle, Clock, Eye, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { query } from "@/lib/db";
import { getWorkspaceContext } from "@/lib/crm/server";
import type { Quotation } from "@/lib/crm/types";

export const dynamic = "force-dynamic";

export default async function QuotationsPage(props: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const searchParams = await props.searchParams;
  const { organization } = await getWorkspaceContext();
  const q = searchParams?.q?.trim() || "";
  const filterStatus = searchParams?.status || "all";

  let sql = `
    SELECT q.*, 
      (SELECT count(*) FROM public.quotation_items WHERE quotation_id = q.id) as item_count
    FROM public.quotations q
    WHERE q.organization_id = $1
  `;
  const params: unknown[] = [organization.id];

  if (q) {
    params.push(`%${q}%`);
    sql += ` AND (q.quote_number ILIKE $${params.length} OR q.customer_name ILIKE $${params.length} OR q.customer_company ILIKE $${params.length})`;
  }

  if (filterStatus && filterStatus !== "all") {
    params.push(filterStatus);
    sql += ` AND q.status = $${params.length}`;
  }

  sql += ` ORDER BY q.created_at DESC`;

  const [quotesRes, kpiRes] = await Promise.all([
    query<Quotation>(sql, params),
    query<{
      total_quoted: string;
      accepted_count: string;
      converted_count: string;
      pending_count: string;
    }>(
      `SELECT 
         coalesce(sum(total_amount), 0) as total_quoted,
         count(*) filter (where status = 'accepted') as accepted_count,
         count(*) filter (where status = 'converted') as converted_count,
         count(*) filter (where status in ('draft', 'sent')) as pending_count
       FROM public.quotations
       WHERE organization_id = $1`,
      [organization.id],
    ),
  ]);

  const quotations = quotesRes.rows;
  const kpis = kpiRes.rows[0];
  const sym = organization.currency_symbol || "₹";

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Quotations & Estimates</h1>
          <p className="text-sm text-slate-500">
            Fininvo sales quoting: Build client proposals, track acceptance, and convert to invoices in 1 click.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/quotations/new">
            <Button className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold flex items-center gap-2 shadow-sm text-xs sm:text-sm">
              <Plus className="h-4 w-4" />
              New Quotation
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Quoted Volume</span>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900">
            {sym}{parseFloat(kpis.total_quoted).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <span className="mt-1 text-xs text-slate-500">All issued estimates</span>
        </div>

        <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">Accepted Quotes</span>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-700">
            {kpis.accepted_count}
          </p>
          <span className="mt-1 text-xs text-emerald-600">Client approved proposals</span>
        </div>

        <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-blue-700">Converted to Invoices</span>
          <p className="mt-1 font-mono text-2xl font-bold text-blue-700">
            {kpis.converted_count}
          </p>
          <span className="mt-1 text-xs text-blue-600">Turned into billed revenue</span>
        </div>

        <div className="rounded-xl border border-amber-100 bg-amber-50/50 p-4 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-amber-700">Pending Follow-up</span>
          <p className="mt-1 font-mono text-2xl font-bold text-amber-700">
            {kpis.pending_count}
          </p>
          <span className="mt-1 text-xs text-amber-600">Draft or sent to client</span>
        </div>
      </div>

      {/* Filter Tabs & Search */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
            {[
              { id: "all", label: "All" },
              { id: "draft", label: "Draft" },
              { id: "sent", label: "Sent" },
              { id: "accepted", label: "Accepted" },
              { id: "converted", label: "Converted to Invoice" },
              { id: "declined", label: "Declined" },
            ].map((tab) => {
              const active = filterStatus === tab.id;
              return (
                <Link
                  key={tab.id}
                  href={`/quotations?status=${tab.id}${q ? `&q=${q}` : ""}`}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition ${
                    active
                      ? "bg-indigo-600 text-white shadow-xs font-semibold"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {tab.label}
                </Link>
              );
            })}
          </div>

          <form className="relative w-full sm:w-64">
            <input type="hidden" name="status" value={filterStatus} />
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              name="q"
              defaultValue={q}
              placeholder="Search quote #, client..."
              className="pl-8 text-xs bg-slate-50 border-slate-200"
            />
          </form>
        </div>

        {/* Quotations List Table */}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                <th className="pb-3 pl-2">Quote #</th>
                <th className="pb-3">Client / Organization</th>
                <th className="pb-3">Date / Valid Until</th>
                <th className="pb-3">Status</th>
                <th className="pb-3 text-right">Quoted Total</th>
                <th className="pb-3 pr-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {quotations.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <FileText className="mx-auto h-8 w-8 mb-2 opacity-50" />
                    No quotations found. Click <strong>New Quotation</strong> to create an estimate.
                  </td>
                </tr>
              ) : (
                quotations.map((q) => {
                  const statusColors: Record<string, string> = {
                    accepted: "bg-emerald-100 text-emerald-800 border-emerald-200",
                    converted: "bg-blue-100 text-blue-800 border-blue-200",
                    sent: "bg-indigo-100 text-indigo-800 border-indigo-200",
                    draft: "bg-slate-100 text-slate-700 border-slate-200",
                    declined: "bg-red-100 text-red-800 border-red-200",
                  };

                  return (
                    <tr key={q.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 pl-2 font-mono font-bold text-indigo-600">
                        <Link href={`/quotations/${q.id}`} className="hover:underline flex items-center gap-1">
                          {q.quote_number}
                          <ArrowUpRight className="h-3 w-3 opacity-60" />
                        </Link>
                      </td>
                      <td className="py-3">
                        <p className="font-semibold text-slate-900">{q.customer_name}</p>
                        {q.customer_company && (
                          <p className="text-[11px] text-slate-500">{q.customer_company}</p>
                        )}
                      </td>
                      <td className="py-3 text-slate-600">
                        <p>{q.issue_date ? new Date(q.issue_date).toLocaleDateString() : "—"}</p>
                        <p className="text-[11px] text-slate-400">Valid to: {q.valid_until ? new Date(q.valid_until).toLocaleDateString() : "—"}</p>
                      </td>
                      <td className="py-3">
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${
                            statusColors[q.status] || "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {q.status === "converted" ? "Converted to Invoice" : q.status}
                        </span>
                      </td>
                      <td className="py-3 text-right font-mono font-bold text-slate-900">
                        {sym}{Number(q.total_amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 pr-2 text-right">
                        <Link href={`/quotations/${q.id}`}>
                          <Button variant="outline" size="sm" className="h-7 px-2 text-xs">
                            <Eye className="h-3 w-3 mr-1" />
                            View
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

