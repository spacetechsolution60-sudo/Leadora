import Link from "next/link";
import { Phone, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { updateLeadStatus } from "@/lib/crm/postgres-actions";
import { formatINR, formatIndiaDate } from "@/lib/formatting";
import { getWorkspaceContext } from "@/lib/crm/server";
import { query } from "@/lib/db";
import { WhatsAppModal } from "@/components/crm/WhatsAppModal";

export const dynamic = "force-dynamic";

const STAGES = [
  { id: "new", label: "New", color: "bg-sky-50 border-sky-200", titleColor: "text-sky-700" },
  { id: "contacted", label: "Contacted", color: "bg-indigo-50 border-indigo-200", titleColor: "text-indigo-700" },
  { id: "qualified", label: "Qualified", color: "bg-purple-50 border-purple-200", titleColor: "text-purple-700" },
  { id: "proposal", label: "Proposal", color: "bg-amber-50 border-amber-200", titleColor: "text-amber-700" },
  { id: "negotiation", label: "Negotiation", color: "bg-pink-50 border-pink-200", titleColor: "text-pink-700" },
  { id: "won", label: "Won", color: "bg-green-50 border-green-200", titleColor: "text-green-700" },
  { id: "lost", label: "Lost", color: "bg-red-50 border-red-200", titleColor: "text-red-700" },
];

export default async function PipelinePage() {
  const { membership } = await getWorkspaceContext();
  const { rows: leads } = await query(
    `select id, name, phone, email, source, service, status, score, value, created_at from public.leads
     where organization_id = $1 order by created_at desc limit 500`,
    [membership.organization_id],
  );

  const canEdit = membership.role !== "viewer";

  return (
    <div className="flex h-full flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Sales Pipeline</h1>
          <p className="text-sm text-slate-500">Track deals through every stage with one-tap outreach.</p>
        </div>
        <Link
          href="/leads"
          className="inline-flex h-9 items-center justify-center rounded-lg bg-blue-600 px-3.5 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-700"
        >
          + Add Opportunity
        </Link>
      </div>

      <div className="flex flex-1 gap-4 overflow-x-auto pb-4">
        {STAGES.map((stage) => {
          const stageLeads = leads.filter((lead) => lead.status === stage.id);
          const stageValue = stageLeads.reduce((total, lead) => total + Number(lead.value ?? 0), 0);
          return (
            <section key={stage.id} className="flex max-h-[calc(100vh-190px)] w-72 shrink-0 flex-col gap-3">
              <header className={`flex items-center justify-between rounded-lg border p-3 shadow-xs ${stage.color}`}>
                <div>
                  <h2 className={`text-xs font-semibold uppercase tracking-wider ${stage.titleColor}`}>
                    {stage.label}
                  </h2>
                  <p className="mt-1 text-[11px] font-medium text-slate-600">
                    {formatINR(stageValue)}
                  </p>
                </div>
                <span className={`rounded-full bg-white/80 px-2.5 py-0.5 text-xs font-bold ${stage.titleColor}`}>
                  {stageLeads.length}
                </span>
              </header>

              <div className="flex flex-1 flex-col gap-3 overflow-y-auto pr-1">
                {!stageLeads.length ? (
                  <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
                    No opportunities
                  </div>
                ) : (
                  stageLeads.map((lead) => (
                    <Card key={lead.id} className="border-slate-200 shadow-xs hover:border-blue-400 hover:shadow-md transition">
                      <CardContent className="p-3.5">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={`/leads/${lead.id}`}
                            className="font-semibold text-sm text-slate-800 hover:text-blue-600 leading-snug line-clamp-1"
                          >
                            {lead.name}
                          </Link>
                          {lead.phone && (
                            <div className="flex items-center gap-1 shrink-0">
                              <WhatsAppModal
                                phone={lead.phone}
                                recipientName={lead.name}
                                service={lead.service}
                                entityType="lead"
                                entityId={lead.id}
                                className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              />
                            </div>
                          )}
                        </div>

                        <p className="mt-1 text-xs text-slate-500 truncate">
                          {lead.service || lead.source || "Manual Lead"}
                        </p>

                        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                          <span className="text-xs font-bold text-slate-800">
                            {formatINR(Number(lead.value ?? 0))}
                          </span>

                          {canEdit ? (
                            <form action={updateLeadStatus} className="flex items-center gap-1">
                              <input type="hidden" name="lead_id" value={lead.id} />
                              <select
                                name="status"
                                defaultValue={lead.status}
                                aria-label={`Move ${lead.name} to stage`}
                                className="h-6.5 max-w-[100px] rounded-md border border-slate-200 bg-white px-1 text-[11px] font-medium text-slate-700"
                              >
                                {STAGES.map((item) => (
                                  <option key={item.id} value={item.id}>{item.label}</option>
                                ))}
                              </select>
                              <button
                                type="submit"
                                className="text-[11px] font-semibold text-blue-600 hover:underline px-1"
                              >
                                Move
                              </button>
                            </form>
                          ) : (
                            <span className="text-[10px] text-slate-400">
                              {formatIndiaDate(lead.created_at)}
                            </span>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
