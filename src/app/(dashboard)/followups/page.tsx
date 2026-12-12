import {
  PhoneCall,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileText,
  Receipt,
  User,
  Plus,
  Share2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { query } from "@/lib/db";
import { getWorkspaceContext } from "@/lib/crm/server";
import { updateFollowupStatus, createFollowup } from "@/lib/crm/invoice-actions";
import { WhatsAppShareButton } from "@/components/crm/InvoicePrintButton";
import type { SalesFollowup } from "@/lib/crm/types";

export const dynamic = "force-dynamic";

export default async function FollowupsPage(props: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const searchParams = await props.searchParams;
  const { organization } = await getWorkspaceContext();
  const filter = searchParams?.filter || "all";

  let sql = `SELECT * FROM public.sales_followups WHERE organization_id = $1`;
  const params: unknown[] = [organization.id];

  if (filter === "pending") {
    sql += ` AND status = 'pending'`;
  } else if (filter === "completed") {
    sql += ` AND status = 'completed'`;
  } else if (filter === "today") {
    sql += ` AND status = 'pending' AND due_date = current_date`;
  }

  sql += ` ORDER BY due_date ASC, priority DESC, created_at DESC`;

  const [followupsRes, kpiRes] = await Promise.all([
    query<SalesFollowup>(sql, params),
    query<{
      total_pending: string;
      due_today: string;
      completed_count: string;
    }>(
      `SELECT 
         count(*) filter (where status = 'pending') as total_pending,
         count(*) filter (where status = 'pending' and due_date = current_date) as due_today,
         count(*) filter (where status = 'completed') as completed_count
       FROM public.sales_followups
       WHERE organization_id = $1`,
      [organization.id],
    ),
  ]);

  const followups = followupsRes.rows;
  const kpis = kpiRes.rows[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Sales & Receivables Follow-ups</h1>
          <p className="text-sm text-slate-500">
            Never miss a deal or overdue payment. Follow up via WhatsApp and direct call with 1 tap.
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-amber-100 bg-amber-50/50 p-4 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-amber-700">Due Today</span>
          <p className="mt-1 font-mono text-2xl font-bold text-amber-700">{kpis.due_today}</p>
          <span className="mt-1 text-xs text-amber-600">Immediate follow-ups required</span>
        </div>

        <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-blue-700">Total Pending Actions</span>
          <p className="mt-1 font-mono text-2xl font-bold text-blue-700">{kpis.total_pending}</p>
          <span className="mt-1 text-xs text-blue-600">Across leads, quotes & invoices</span>
        </div>

        <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">Completed Follow-ups</span>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-700">{kpis.completed_count}</p>
          <span className="mt-1 text-xs text-emerald-600">Successfully handled</span>
        </div>
      </div>

      {/* Quick Add Follow-up & Follow-up List */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Follow-ups List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3 mb-4">
              {[
                { id: "all", label: "All Follow-ups" },
                { id: "today", label: "Due Today" },
                { id: "pending", label: "Pending" },
                { id: "completed", label: "Completed" },
              ].map((tab) => (
                <a
                  key={tab.id}
                  href={`/followups?filter=${tab.id}`}
                  className={`rounded-lg px-3 py-1 text-xs font-medium transition ${
                    filter === tab.id
                      ? "bg-blue-600 text-white font-semibold shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {tab.label}
                </a>
              ))}
            </div>

            <div className="space-y-3">
              {followups.length === 0 ? (
                <div className="py-12 text-center text-slate-400">
                  <Clock className="mx-auto h-8 w-8 mb-2 opacity-50" />
                  No follow-ups found for this view.
                </div>
              ) : (
                followups.map((f) => {
                  const isDone = f.status === "completed";
                  const isUrgent = f.priority === "urgent" || f.priority === "high";

                  return (
                    <div
                      key={f.id}
                      className={`rounded-xl border p-4 transition ${
                        isDone
                          ? "bg-slate-50/60 border-slate-200 opacity-60"
                          : isUrgent
                          ? "bg-red-50/30 border-red-200"
                          : "bg-white border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span
                              className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                                f.entity_type === "invoice"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : f.entity_type === "quotation"
                                  ? "bg-indigo-100 text-indigo-800"
                                  : "bg-blue-100 text-blue-800"
                              }`}
                            >
                              {f.entity_type}
                            </span>
                            <span
                              className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                                f.priority === "urgent"
                                  ? "bg-red-100 text-red-700"
                                  : f.priority === "high"
                                  ? "bg-amber-100 text-amber-700"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {f.priority}
                            </span>
                            <span className="text-xs text-slate-400">
                              Due: {new Date(f.due_date).toLocaleDateString()}
                            </span>
                          </div>

                          <h3 className={`text-sm font-bold ${isDone ? "line-through text-slate-500" : "text-slate-900"}`}>
                            {f.title}
                          </h3>

                          {f.notes && <p className="text-xs text-slate-600 leading-relaxed">{f.notes}</p>}

                          {(f.contact_name || f.contact_phone) && (
                            <div className="flex items-center gap-3 text-xs text-slate-500 pt-1">
                              {f.contact_name && <span className="font-medium text-slate-700">Contact: {f.contact_name}</span>}
                              {f.contact_phone && <span>Phone: {f.contact_phone}</span>}
                            </div>
                          )}
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2 shrink-0">
                          {f.contact_phone && !isDone && (
                            <>
                              <a
                                href={`tel:${f.contact_phone}`}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                              >
                                <PhoneCall className="h-3.5 w-3.5 text-blue-600" />
                                Call
                              </a>

                              <WhatsAppShareButton
                                phone={f.contact_phone}
                                message={`Hello ${f.contact_name || ""},\n\nHope you are doing well! Following up regarding ${f.title} from ${organization.name}. Please let us know if you need any clarification.`}
                                label="WhatsApp"
                              />
                            </>
                          )}

                          {!isDone ? (
                            <form action={updateFollowupStatus.bind(null, f.id, "completed")}>
                              <Button
                                type="submit"
                                variant="outline"
                                size="sm"
                                className="h-8 text-xs text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                                Done
                              </Button>
                            </form>
                          ) : (
                            <form action={updateFollowupStatus.bind(null, f.id, "pending")}>
                              <Button
                                type="submit"
                                variant="ghost"
                                size="sm"
                                className="h-8 text-xs text-slate-400 hover:text-slate-600"
                              >
                                Reopen
                              </Button>
                            </form>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Schedule Follow-up Card */}
        <div className="lg:col-span-1">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sticky top-4">
            <h3 className="text-base font-bold text-slate-800 flex items-center gap-2 mb-1">
              <Calendar className="h-4 w-4 text-blue-600" />
              Schedule Follow-up
            </h3>
            <p className="text-xs text-slate-500 mb-4">Set a reminder for a lead, quote or invoice.</p>

            <form action={createFollowup} className="space-y-3.5">
              <div className="space-y-1">
                <Label htmlFor="title" className="text-xs font-semibold">Follow-up Title *</Label>
                <Input
                  id="title"
                  name="title"
                  required
                  placeholder="e.g. Call client for contract review"
                  className="text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label htmlFor="entity_type" className="text-xs font-semibold">Category</Label>
                  <select
                    id="entity_type"
                    name="entity_type"
                    defaultValue="lead"
                    className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs shadow-xs focus:outline-none"
                  >
                    <option value="lead">Sales Lead</option>
                    <option value="quotation">Quotation / Quote</option>
                    <option value="invoice">Invoice / Receivables</option>
                    <option value="general">General Task</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="priority" className="text-xs font-semibold">Priority</Label>
                  <select
                    id="priority"
                    name="priority"
                    defaultValue="normal"
                    className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs shadow-xs focus:outline-none"
                  >
                    <option value="normal">Normal</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="contact_name" className="text-xs font-semibold">Contact / Prospect Name</Label>
                <Input
                  id="contact_name"
                  name="contact_name"
                  placeholder="e.g. Vikram Malhotra"
                  className="text-xs"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="contact_phone" className="text-xs font-semibold">WhatsApp / Phone</Label>
                <Input
                  id="contact_phone"
                  name="contact_phone"
                  placeholder="+91 98201 12345"
                  className="text-xs"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="due_date" className="text-xs font-semibold">Due Date</Label>
                <Input
                  id="due_date"
                  name="due_date"
                  type="date"
                  defaultValue={new Date().toISOString().split("T")[0]}
                  className="text-xs"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="notes" className="text-xs font-semibold">Follow-up Notes</Label>
                <Input
                  id="notes"
                  name="notes"
                  placeholder="Specific points to discuss or agenda"
                  className="text-xs"
                />
              </div>

              <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs mt-2">
                <Plus className="h-3.5 w-3.5 mr-1" />
                Add Follow-up Reminder
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

