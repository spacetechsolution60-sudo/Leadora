import {
  BarChart3,
  Building2,
  ContactRound,
  ListTodo,
  Target,
  Receipt,
  CreditCard,
  AlertTriangle,
  FileText,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatINR, formatIndiaDateTime } from "@/lib/formatting";
import { getWorkspaceContext } from "@/lib/crm/server";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

const STAGES = [
  { id: "new", label: "New", color: "bg-sky-500" },
  { id: "contacted", label: "Contacted", color: "bg-blue-500" },
  { id: "qualified", label: "Qualified", color: "bg-emerald-500" },
  { id: "proposal", label: "Proposal", color: "bg-amber-500" },
  { id: "negotiation", label: "Negotiation", color: "bg-orange-500" },
  { id: "won", label: "Won", color: "bg-green-600" },
  { id: "lost", label: "Lost", color: "bg-rose-500" },
];

type AuditRow = {
  id: number;
  actor_id: string | null;
  action: string;
  table_name: string;
  record_id: string | null;
  created_at: string;
  actor_name: string | null;
};

export default async function AnalyticsPage() {
  const { organization, membership } = await getWorkspaceContext();

  const [{ rows: metricRows }, { rows: erpRows }, { rows: auditLogs }] = await Promise.all([
    query<{
      total_leads: number;
      won_leads: number;
      open_pipeline: number;
      overdue_tasks: number;
      total_contacts: number;
      total_companies: number;
      open_tasks: number;
      stages: Record<string, number>;
    }>(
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
    query<{
      total_invoiced: string;
      total_collected: string;
      total_outstanding: string;
      total_quotes: string;
    }>(
      `select
         coalesce((select sum(total_amount) from public.invoices where organization_id = $1), 0) as total_invoiced,
         coalesce((select sum(paid_amount) from public.invoices where organization_id = $1), 0) as total_collected,
         coalesce((select sum(balance_amount) from public.invoices where organization_id = $1), 0) as total_outstanding,
         (select count(*)::text from public.quotations where organization_id = $1) as total_quotes`,
      [membership.organization_id],
    ),
    query<AuditRow>(
      `select a.id, a.actor_id, a.action, a.table_name, a.record_id, a.created_at, u.name as actor_name
       from public.audit_logs a
       left join public."user" u on u.id = a.actor_id
       where a.organization_id = $1
       order by a.created_at desc
       limit 50`,
      [membership.organization_id],
    ),
  ]);

  const metrics = metricRows[0] || {
    total_leads: 0,
    won_leads: 0,
    open_pipeline: 0,
    overdue_tasks: 0,
    total_contacts: 0,
    total_companies: 0,
    open_tasks: 0,
    stages: {},
  };

  const erp = erpRows[0] || {
    total_invoiced: "0",
    total_collected: "0",
    total_outstanding: "0",
    total_quotes: "0",
  };

  const sym = organization.currency_symbol || "₹";
  const stageCounts = (metrics.stages as Record<string, number>) || {};
  const maxStage = Math.max(1, ...Object.values(stageCounts));
  const canViewAudit = ["owner", "admin", "manager"].includes(membership.role);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">ERP & Revenue Analytics</h1>
        <p className="text-sm text-slate-500">
          Real-time financial performance, cash collection rates, sales conversion funnel, and audit trail for {organization.name}.
        </p>
      </div>

      {/* Fininvo Financial KPI Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="border-blue-100 shadow-sm bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Invoiced</CardTitle>
            <Receipt className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-mono font-bold text-slate-900">
              {sym}{parseFloat(erp.total_invoiced).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </p>
            <p className="mt-1 text-xs text-slate-500">Gross billing billed to clients</p>
          </CardContent>
        </Card>

        <Card className="border-emerald-100 shadow-sm bg-emerald-50/40">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-emerald-700">Cash Collected</CardTitle>
            <CreditCard className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-mono font-bold text-emerald-700">
              {sym}{parseFloat(erp.total_collected).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </p>
            <p className="mt-1 text-xs text-emerald-600">Settled receipts via Bank / UPI</p>
          </CardContent>
        </Card>

        <Card className="border-amber-100 shadow-sm bg-amber-50/40">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-amber-700">Pending Receivables</CardTitle>
            <AlertTriangle className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-mono font-bold text-amber-700">
              {sym}{parseFloat(erp.total_outstanding).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </p>
            <p className="mt-1 text-xs text-amber-600">Uncollected client balances</p>
          </CardContent>
        </Card>

        <Card className="border-indigo-100 shadow-sm bg-indigo-50/40">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-indigo-700">Open Sales Pipeline</CardTitle>
            <Target className="h-4 w-4 text-indigo-600" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-mono font-bold text-indigo-700">{formatINR(Number(metrics.open_pipeline || 0))}</p>
            <p className="mt-1 text-xs text-indigo-600">{metrics.total_leads} prospect deals</p>
          </CardContent>
        </Card>
      </div>

      {/* Funnel & Audit Logs */}
      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-bold text-slate-800">Sales Funnel & Stage Progression</CardTitle>
            <CardDescription className="text-xs">Opportunity volume distribution across pipeline stages.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {STAGES.map((stage) => {
              const count = stageCounts[stage.id] ?? 0;
              return (
                <div key={stage.id} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-slate-700">{stage.label}</span>
                    <span className="font-mono text-slate-500">
                      {count} ({metrics.total_leads ? Math.round((count / metrics.total_leads) * 100) : 0}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full ${stage.color} rounded-full transition-all`}
                      style={{ width: `${(count / maxStage) * 100}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {canViewAudit && (
          <Card className="border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base font-bold text-slate-800">Workspace Activity Audit Trail</CardTitle>
              <CardDescription className="text-xs">Security and operational events recorded in real-time.</CardDescription>
            </CardHeader>
            <CardContent>
              {auditLogs.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">No audit entries recorded yet.</p>
              ) : (
                <div className="max-h-80 overflow-y-auto space-y-2.5 pr-2">
                  {auditLogs.slice(0, 15).map((log) => (
                    <div key={log.id} className="flex items-center justify-between border-b border-slate-100 pb-2 text-xs">
                      <div>
                        <span className="font-semibold text-slate-800 uppercase text-[10px] bg-slate-100 px-1.5 py-0.5 rounded mr-1.5">
                          {log.action}
                        </span>
                        <span className="text-slate-600">{log.table_name}</span>
                        {log.actor_name && <span className="text-slate-400 block text-[11px]">by {log.actor_name}</span>}
                      </div>
                      <span className="text-[11px] text-slate-400">{formatIndiaDateTime(log.created_at)}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
