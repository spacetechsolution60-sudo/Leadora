import Link from "next/link";
import { Plus, Receipt, Search, CheckCircle2, Clock, AlertTriangle, ArrowUpRight, Share2, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { query } from "@/lib/db";
import { getWorkspaceContext } from "@/lib/crm/server";
import type { Invoice } from "@/lib/crm/types";

export const dynamic = "force-dynamic";

export default async function InvoicesPage(props: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const searchParams = await props.searchParams;
  const { organization } = await getWorkspaceContext();
  const q = searchParams?.q?.trim() || "";
  const filterStatus = searchParams?.status || "all";

  let sql = `
    SELECT i.*, 
      (SELECT count(*) FROM public.invoice_items WHERE invoice_id = i.id) as item_count
    FROM public.invoices i
    WHERE i.organization_id = $1
  `;
  const params: unknown[] = [organization.id];

  if (q) {
    params.push(`%${q}%`);
    sql += ` AND (i.invoice_number ILIKE $${params.length} OR i.customer_name ILIKE $${params.length} OR i.customer_company ILIKE $${params.length})`;
  }

  if (filterStatus && filterStatus !== "all") {
    params.push(filterStatus);
    sql += ` AND i.status = $${params.length}`;
  }

  sql += ` ORDER BY i.created_at DESC`;

  const [invoicesRes, kpiRes] = await Promise.all([
    query<Invoice>(sql, params),
    query<{
      total_invoiced: string;
      total_collected: string;
      total_outstanding: string;
      overdue_count: string;
    }>(
      `SELECT 
         coalesce(sum(total_amount), 0) as total_invoiced,
         coalesce(sum(paid_amount), 0) as total_collected,
         coalesce(sum(balance_amount), 0) as total_outstanding,
         count(*) filter (where status = 'overdue' or (status = 'unpaid' and due_date < current_date)) as overdue_count
       FROM public.invoices
       WHERE organization_id = $1`,
      [organization.id],
    ),
  ]);

  const invoices = invoicesRes.rows;
  const kpis = kpiRes.rows[0];
  const sym = organization.currency_symbol || "₹";

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Invoices & Billing</h1>
          <p className="text-sm text-slate-500">
            Fininvo billing engine: Track customer invoices, collect payments, and manage receivables.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/invoices/new">
            <Button className="bg-blue-600 hover:bg-blue-700 text-white font-semibold flex items-center gap-2 shadow-sm text-xs sm:text-sm">
              <Plus className="h-4 w-4" />
              Create Invoice
            </Button>
          </Link>
        </div>
      </div>

      {/* Fininvo Financial KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Invoiced</span>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900">
            {sym}{parseFloat(kpis.total_invoiced).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <span className="mt-1 text-xs text-slate-500">Gross billing volume</span>
        </div>

        <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">Collected Revenue</span>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-700">
            {sym}{parseFloat(kpis.total_collected).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <span className="mt-1 text-xs text-emerald-600">Settled in bank / UPI</span>
        </div>

        <div className="rounded-xl border border-amber-100 bg-amber-50/50 p-4 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-amber-700">Outstanding Receivables</span>
          <p className="mt-1 font-mono text-2xl font-bold text-amber-700">
            {sym}{parseFloat(kpis.total_outstanding).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <span className="mt-1 text-xs text-amber-600">Uncollected client balances</span>
        </div>

        <div className="rounded-xl border border-red-100 bg-red-50/50 p-4 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-red-700">Overdue Invoices</span>
          <p className="mt-1 font-mono text-2xl font-bold text-red-700">
            {kpis.overdue_count}
          </p>
          <span className="mt-1 text-xs text-red-600">Requires follow-up</span>
        </div>
      </div>

      {/* Filter Tabs & Search */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Status Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
            {[
              { id: "all", label: "All" },
              { id: "unpaid", label: "Unpaid" },
              { id: "partial", label: "Partially Paid" },
              { id: "paid", label: "Paid" },
              { id: "overdue", label: "Overdue" },
              { id: "draft", label: "Draft" },
            ].map((tab) => {
              const active = filterStatus === tab.id;
              return (
                <Link
                  key={tab.id}
                  href={`/invoices?status=${tab.id}${q ? `&q=${q}` : ""}`}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition ${
                    active
                      ? "bg-blue-600 text-white shadow-xs font-semibold"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {tab.label}
                </Link>
              );
            })}
          </div>

          {/* Search */}
          <form className="relative w-full sm:w-64">
            <input type="hidden" name="status" value={filterStatus} />
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              name="q"
              defaultValue={q}
              placeholder="Search invoice #, customer..."
              className="pl-8 text-xs bg-slate-50 border-slate-200"
            />
          </form>
        </div>

        {/* Invoices List Table */}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                <th className="pb-3 pl-2">Invoice #</th>
                <th className="pb-3">Customer / Enterprise</th>
                <th className="pb-3">Issue / Due Date</th>
                <th className="pb-3">Status</th>
                <th className="pb-3 text-right">Total Amount</th>
                <th className="pb-3 text-right">Balance Due</th>
                <th className="pb-3 pr-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoices.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <Receipt className="mx-auto h-8 w-8 mb-2 opacity-50" />
                    No invoices found. Click <strong>Create Invoice</strong> to issue your first bill.
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => {
                  const statusColors: Record<string, string> = {
                    paid: "bg-emerald-100 text-emerald-800 border-emerald-200",
                    partial: "bg-amber-100 text-amber-800 border-amber-200",
                    unpaid: "bg-blue-100 text-blue-800 border-blue-200",
                    overdue: "bg-red-100 text-red-800 border-red-200",
                    draft: "bg-slate-100 text-slate-700 border-slate-200",
                    cancelled: "bg-slate-100 text-slate-400 border-slate-200",
                  };

                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 pl-2 font-mono font-bold text-blue-600">
                        <Link href={`/invoices/${inv.id}`} className="hover:underline flex items-center gap-1">
                          {inv.invoice_number}
                          <ArrowUpRight className="h-3 w-3 opacity-60" />
                        </Link>
                      </td>
                      <td className="py-3">
                        <p className="font-semibold text-slate-900">{inv.customer_name}</p>
                        {inv.customer_company && (
                          <p className="text-[11px] text-slate-500">{inv.customer_company}</p>
                        )}
                      </td>
                      <td className="py-3 text-slate-600">
                        <p>{inv.issue_date ? new Date(inv.issue_date).toLocaleDateString() : "—"}</p>
                        <p className="text-[11px] text-slate-400">Due: {inv.due_date ? new Date(inv.due_date).toLocaleDateString() : "—"}</p>
                      </td>
                      <td className="py-3">
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${
                            statusColors[inv.status] || "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {inv.status}
                        </span>
                      </td>
                      <td className="py-3 text-right font-mono font-semibold text-slate-900">
                        {sym}{Number(inv.total_amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 text-right font-mono font-bold text-slate-800">
                        {Number(inv.balance_amount) > 0 ? (
                          <span className="text-red-600">
                            {sym}{Number(inv.balance_amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </span>
                        ) : (
                          <span className="text-emerald-600">₹0.00 (Cleared)</span>
                        )}
                      </td>
                      <td className="py-3 pr-2 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link href={`/invoices/${inv.id}`}>
                            <Button variant="outline" size="sm" className="h-7 px-2 text-xs">
                              <Eye className="h-3 w-3 mr-1" />
                              View
                            </Button>
                          </Link>
                        </div>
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

