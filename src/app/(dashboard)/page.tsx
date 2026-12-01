import Link from "next/link";
import {
  ArrowRight,
  BriefcaseBusiness,
  CalendarClock,
  CircleDollarSign,
  MessageCircle,
  Phone,
  Plus,
  Receipt,
  FileText,
  Target,
  Users,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatINR, formatIndiaDateTime } from "@/lib/formatting";
import { parseDashboardMetrics } from "@/lib/crm/metrics";
import { getWorkspaceContext } from "@/lib/crm/server";
import { query } from "@/lib/db";
import { WhatsAppModal } from "@/components/crm/WhatsAppModal";
import type { Invoice, SalesFollowup } from "@/lib/crm/types";

export const dynamic = "force-dynamic";

const STAGES = [
  { id: "new", title: "New", color: "bg-sky-500" },
  { id: "contacted", title: "Contacted", color: "bg-blue-500" },
  { id: "qualified", title: "Qualified", color: "bg-emerald-500" },
  { id: "proposal", title: "Proposal", color: "bg-amber-500" },
  { id: "negotiation", title: "Negotiation", color: "bg-orange-500" },
  { id: "won", title: "Won", color: "bg-green-600" },
  { id: "lost", title: "Lost", color: "bg-rose-500" },
];

export default async function Dashboard() {
  const { user, organization, membership } = await getWorkspaceContext();

  const [
    { rows: summaries },
    { rows: leads },
    { rows: recentInvoices },
    { rows: erpMetrics },
    { rows: followups },
  ] = await Promise.all([
    query(
      `select
        (select count(*)::int from public.leads where organization_id = $1) as total_leads,
        (select count(*)::int from public.leads where organization_id = $1 and status = 'won') as won_leads,
        coalesce((select sum(value)::float8 from public.leads where organization_id = $1 and status not in ('won', 'lost')), 0)::float8 as open_pipeline,
        (select count(*)::int from public.tasks where organization_id = $1 and status not in ('completed', 'cancelled') and due_at < now()) as overdue_tasks,
        (select count(*)::int from public.contacts where organization_id = $1) as total_contacts,
        (select count(*)::int from public.companies where organization_id = $1) as total_companies,
        (select count(*)::int from public.tasks where organization_id = $1 and status in ('open', 'in_progress')) as open_tasks,
        coalesce((select jsonb_object_agg(status, stage_count) from (
          select status, count(*)::int as stage_count from public.leads where organization_id = $1 group by status
        ) stage_counts), '{}'::jsonb) as stages`,
      [membership.organization_id],
    ),
    query(
      `select id, name, email, phone, source, service, status, value, created_at from public.leads
       where organization_id = $1 order by created_at desc limit 10`,
      [membership.organization_id],
    ),
    query<Invoice>(
      `select * from public.invoices where organization_id = $1 order by created_at desc limit 5`,
      [membership.organization_id],
    ),
    query<{
      total_invoiced: string;
      total_collected: string;
      total_outstanding: string;
      quote_count: string;
    }>(
      `select
         coalesce((select sum(total_amount) from public.invoices where organization_id = $1), 0) as total_invoiced,
         coalesce((select sum(paid_amount) from public.invoices where organization_id = $1), 0) as total_collected,
         coalesce((select sum(balance_amount) from public.invoices where organization_id = $1), 0) as total_outstanding,
         (select count(*)::text from public.quotations where organization_id = $1) as quote_count`,
      [membership.organization_id],
    ),
    query<SalesFollowup>(
      `select * from public.sales_followups
       where organization_id = $1 and status = 'pending'
       order by due_date asc, priority desc limit 5`,
      [membership.organization_id],
    ),
  ]);

  const metrics = parseDashboardMetrics(summaries[0]);
  const erp = erpMetrics[0];
  const sym = organization.currency_symbol || "₹";

  const today = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Asia/Kolkata",
  }).format(new Date());

  const firstName = user.name?.split(" ")[0] || user.email?.split("@")[0] || "User";

  return (
    <div className="mx-auto flex max-w-[1500px] flex-col gap-6">
      {/* Top Welcome & Quick Actions */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
            {organization.name} · {today}
          </p>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-900">
            Welcome back, {firstName}
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Full CRM & ERP operations overview: sales pipeline, client quotations, and Fininvo billing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/invoices/new"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-700"
          >
            <Receipt className="h-3.5 w-3.5" />
            + New Invoice
          </Link>
          <Link
            href="/quotations/new"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            <FileText className="h-3.5 w-3.5" />
            + New Quotation
          </Link>
          <Link
            href="/leads"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Lead
          </Link>
        </div>
      </div>

      {/* Fininvo Financial & ERP Top KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-blue-100 bg-white p-4 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Invoiced</span>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900">
            {sym}{parseFloat(erp.total_invoiced).toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
          <span className="mt-1 text-xs text-slate-500">Gross billing generated</span>
        </div>

        <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">Collected Revenue</span>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-700">
            {sym}{parseFloat(erp.total_collected).toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
          <span className="mt-1 text-xs text-emerald-600">Cleared in bank / UPI</span>
        </div>

        <div className="rounded-xl border border-amber-100 bg-amber-50/50 p-4 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-amber-700">Outstanding Receivables</span>
          <p className="mt-1 font-mono text-2xl font-bold text-amber-700">
            {sym}{parseFloat(erp.total_outstanding).toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
          <span className="mt-1 text-xs text-amber-600">Pending customer balance</span>
        </div>

        <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-indigo-700">Open Sales Pipeline</span>
          <p className="mt-1 font-mono text-2xl font-bold text-indigo-700">
            {formatINR(metrics.open_pipeline)}
          </p>
          <span className="mt-1 text-xs text-indigo-600">{metrics.total_leads} active deal opportunities</span>
        </div>
      </div>

      {/* Middle Grid: Pipeline & Receivables Follow-ups */}
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Sales Pipeline Stages */}
        <Card className="border-slate-200/80 shadow-sm lg:col-span-1">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-sm">
                <BriefcaseBusiness className="h-4 w-4 text-blue-600" />
                Sales Pipeline Funnel
              </CardTitle>
              <p className="text-[11px] text-slate-500 mt-0.5">Leads by stage progression</p>
            </div>
            <Link href="/pipeline" className="text-xs font-semibold text-blue-700 hover:underline flex items-center gap-1">
              View Kanban <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {STAGES.map((stage) => {
              const count = metrics.stages[stage.id] ?? 0;
              const maxStage = Math.max(1, ...Object.values(metrics.stages));
              return (
                <div key={stage.id}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="capitalize text-slate-600 font-medium">{stage.title}</span>
                    <span className="font-semibold tabular-nums text-slate-800">{count}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${stage.color}`}
                      style={{ width: `${Math.max(count ? 4 : 0, (count / maxStage) * 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* Priority Sales & Receivables Follow-ups */}
        <Card className="border-slate-200/80 shadow-sm lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-sm">
                <CalendarClock className="h-4 w-4 text-amber-600" />
                Priority Follow-ups & Reminders
              </CardTitle>
              <p className="text-[11px] text-slate-500 mt-0.5">Pending quotes, overdue invoices & client touchpoints</p>
            </div>
            <Link href="/followups" className="text-xs font-semibold text-blue-700 hover:underline flex items-center gap-1">
              All Follow-ups <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent>
            {followups.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">All follow-ups are up to date.</p>
            ) : (
              <div className="space-y-2.5">
                {followups.map((f) => (
                  <div
                    key={f.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-lg border border-slate-100 bg-slate-50/50 p-2.5 hover:bg-slate-50 transition"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`rounded px-1.5 py-0.2 text-[9px] font-bold uppercase ${
                            f.entity_type === "invoice"
                              ? "bg-emerald-100 text-emerald-800"
                              : f.entity_type === "quotation"
                              ? "bg-indigo-100 text-indigo-800"
                              : "bg-blue-100 text-blue-800"
                          }`}
                        >
                          {f.entity_type}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-800">{f.title}</span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {f.contact_name ? `${f.contact_name} · ` : ""}Due: {new Date(f.due_date).toLocaleDateString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {f.contact_phone && (
                        <>
                          <a
                            href={`tel:${f.contact_phone}`}
                            className="inline-flex items-center gap-1 rounded bg-white border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <Phone className="h-3 w-3 text-blue-600" />
                            Call
                          </a>
                          <a
                            href={`https://wa.me/${f.contact_phone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
                              `Hello ${f.contact_name || ""}, following up from ${organization.name} regarding: ${f.title}`,
                            )}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                          >
                            <MessageCircle className="h-3 w-3" />
                            WhatsApp
                          </a>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bottom Grid: Recent Invoices & Recent Leads */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Recent Invoices Table */}
        <Card className="border-slate-200/80 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Receipt className="h-4 w-4 text-blue-600" />
                Recent Invoices & Receivables
              </CardTitle>
              <p className="text-[11px] text-slate-500 mt-0.5">Fininvo customer billing log</p>
            </div>
            <Link href="/invoices" className="text-xs font-semibold text-blue-700 hover:underline">
              View all invoices
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-100 bg-slate-50/50 text-slate-400 font-semibold uppercase">
                  <tr>
                    <th className="py-2.5 px-4">Invoice #</th>
                    <th className="py-2.5 px-3">Client</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-4 text-right">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentInvoices.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-slate-400">
                        No invoices created yet.
                      </td>
                    </tr>
                  ) : (
                    recentInvoices.map((inv) => (
                      <tr key={inv.id} className="hover:bg-slate-50 transition">
                        <td className="py-2.5 px-4 font-mono font-bold text-blue-600">
                          <Link href={`/invoices/${inv.id}`} className="hover:underline">
                            {inv.invoice_number}
                          </Link>
                        </td>
                        <td className="py-2.5 px-3">
                          <p className="font-semibold text-slate-800">{inv.customer_name}</p>
                          {inv.customer_company && (
                            <p className="text-[10px] text-slate-400">{inv.customer_company}</p>
                          )}
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                              inv.status === "paid"
                                ? "bg-emerald-100 text-emerald-800"
                                : inv.status === "partial"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-blue-100 text-blue-800"
                            }`}
                          >
                            {inv.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-800">
                          {Number(inv.balance_amount) > 0 ? (
                            <span className="text-red-600">
                              {sym}{Number(inv.balance_amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </span>
                          ) : (
                            <span className="text-emerald-600">Cleared</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Recent Leads */}
        <Card className="border-slate-200/80 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Users className="h-4 w-4 text-blue-600" />
                Recent CRM Inbound Leads
              </CardTitle>
              <p className="text-[11px] text-slate-500 mt-0.5">Latest outreach and prospective deals</p>
            </div>
            <Link href="/leads" className="text-xs font-semibold text-blue-700 hover:underline">
              View all leads
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-100 bg-slate-50/50 text-slate-400 font-semibold uppercase">
                  <tr>
                    <th className="py-2.5 px-4">Lead Name</th>
                    <th className="py-2.5 px-3">Service</th>
                    <th className="py-2.5 px-3">Stage</th>
                    <th className="py-2.5 px-4 text-right">Deal Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {leads.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50 transition">
                      <td className="py-2.5 px-4 font-semibold text-slate-800">
                        <Link href={`/leads/${l.id}`} className="hover:underline">
                          {l.name}
                        </Link>
                      </td>
                      <td className="py-2.5 px-3 text-slate-500 truncate max-w-[140px]">
                        {l.service || "General Inquiry"}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-700">
                          {l.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-800">
                        {formatINR(Number(l.value) || 0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
