import Link from "next/link";
import { Plus, Search, Users, Phone, Trash2 } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { createLead, deleteLead } from "@/lib/crm/postgres-actions";
import { formatINR, formatIndiaDate } from "@/lib/formatting";
import { getWorkspaceContext } from "@/lib/crm/server";
import { query as dbQuery } from "@/lib/db";
import { WhatsAppModal } from "@/components/crm/WhatsAppModal";
import { LeadExportImport } from "@/components/crm/LeadExportImport";

type Props = { searchParams: Promise<{ q?: string; status?: string }> };

const STATUSES = ["new", "contacted", "qualified", "proposal", "negotiation", "won", "lost"];

type LeadRow = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  source: string | null;
  service: string | null;
  company_id: string | null;
  status: string;
  score: number;
  value: number;
  created_at: string;
};

export default async function LeadsPage({ searchParams }: Props) {
  const [{ user, membership }, params] = await Promise.all([
    getWorkspaceContext(),
    searchParams,
  ]);
  const query = params.q?.trim() ?? "";
  const status = params.status && STATUSES.includes(params.status) ? params.status : "";

  const [{ rows: leads }, { rows: companies }] = await Promise.all([
    dbQuery<LeadRow>(
      `select * from public.leads where organization_id = $1
       and ($2 = '' or name ilike '%' || $2 || '%' or email ilike '%' || $2 || '%' or phone ilike '%' || $2 || '%')
       and ($3 = '' or status = $3)
       order by created_at desc limit 500`,
      [membership.organization_id, query, status],
    ),
    dbQuery("select id, name from public.companies where organization_id = $1 order by name", [membership.organization_id]),
  ]);
  const canEdit = membership.role !== "viewer";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Leads</h1>
          <p className="text-sm text-slate-500">Capture, qualify, message on WhatsApp, and convert every opportunity.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <LeadExportImport leads={leads} />
          <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-semibold text-blue-700">
            {leads.length} records
          </span>
        </div>
      </div>

      {canEdit && (
        <details className="rounded-xl border border-blue-100 bg-white shadow-sm">
          <summary className="flex cursor-pointer list-none items-center gap-2 p-4 text-sm font-semibold text-blue-700">
            <Plus className="h-4 w-4" /> Add a new lead
          </summary>
          <form action={createLead} className="grid gap-3 border-t border-slate-100 p-4 sm:grid-cols-2 lg:grid-cols-4">
            <Input name="name" placeholder="Full name *" required maxLength={200} />
            <Input name="email" placeholder="Work email" type="email" maxLength={320} />
            <Input name="phone" placeholder="Phone (+91 98765 43210)" maxLength={40} />
            <Input name="source" placeholder="Lead source (e.g. WhatsApp, Facebook, Website)" maxLength={100} />
            <Input name="service" placeholder="Product or service" maxLength={160} />
            <select name="company_id" defaultValue="" className="h-9 rounded-lg border border-input bg-white px-3 text-sm">
              <option value="">No company linked</option>
              {companies.map((company) => (
                <option key={company.id} value={company.id}>{company.name}</option>
              ))}
            </select>
            <Input name="value" type="number" min="0" step="0.01" placeholder="Deal value (₹)" />
            <Button type="submit" className="bg-blue-600 hover:bg-blue-700">Create lead</Button>
          </form>
        </details>
      )}

      <Card className="overflow-hidden border-slate-100 shadow-sm">
        <CardHeader className="border-b border-slate-100 p-4">
          <form action="/leads" className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-52 flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                name="q"
                defaultValue={query}
                type="search"
                placeholder="Search name, email or phone..."
                className="pl-9"
              />
            </div>
            <select
              name="status"
              defaultValue={status}
              className="h-9 rounded-lg border border-input bg-white px-3 text-sm"
            >
              <option value="">All statuses</option>
              {STATUSES.map((item) => (
                <option key={item} value={item}>{item.replace("_", " ")}</option>
              ))}
            </select>
            <Button variant="outline" type="submit">Search</Button>
            {(query || status) && <Link href="/leads" className="text-sm text-blue-700">Clear</Link>}
          </form>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-4">Lead</th>
                  <th className="px-6 py-4">Source / service</th>
                  <th className="px-6 py-4">Stage</th>
                  <th className="px-6 py-4">Deal value</th>
                  <th className="px-6 py-4">Quick Actions</th>
                  <th className="px-6 py-4">Created</th>
                  {canEdit && <th className="px-4 py-4 text-right">Action</th>}
                </tr>
              </thead>
              <tbody>
                {!leads.length ? (
                  <tr>
                    <td colSpan={canEdit ? 7 : 6} className="px-6 py-12 text-center text-slate-500">
                      <Users className="mx-auto mb-2 h-6 w-6 text-slate-300" />
                      No leads match this view. Add your first lead above.
                    </td>
                  </tr>
                ) : (
                  leads.map((lead) => (
                    <tr key={lead.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/60">
                      <td className="px-6 py-4">
                        <Link href={`/leads/${lead.id}`} className="flex items-center gap-3 hover:text-blue-700">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className="bg-blue-100 text-blue-700 text-xs font-semibold">
                              {lead.name.slice(0, 1).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <span>
                            <span className="block font-medium text-slate-800">{lead.name}</span>
                            <span className="text-xs text-slate-500">{lead.email || lead.phone || "No contact details"}</span>
                          </span>
                        </Link>
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {lead.source || "Manual"}
                        <span className="block text-xs text-slate-400">{lead.service || "—"}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium capitalize text-slate-700">
                          {lead.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-slate-700 font-medium tabular-nums">
                        {formatINR(Number(lead.value ?? 0), 0)}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          {lead.phone ? (
                            <>
                              <a
                                href={`tel:${lead.phone}`}
                                title={`Call ${lead.name}`}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100"
                              >
                                <Phone className="h-3.5 w-3.5" />
                              </a>
                              <WhatsAppModal
                                phone={lead.phone}
                                recipientName={lead.name}
                                service={lead.service}
                                entityType="lead"
                                entityId={lead.id}
                              />
                            </>
                          ) : (
                            <span className="text-xs text-slate-400">No phone</span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-slate-500 text-xs">
                        {formatIndiaDate(lead.created_at)}
                      </td>
                      {canEdit && (
                        <td className="px-4 py-4 text-right">
                          <form action={deleteLead} className="inline">
                            <input type="hidden" name="lead_id" value={lead.id} />
                            <button
                              type="submit"
                              title="Delete lead"
                              className="text-slate-400 hover:text-red-600 transition p-1"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </form>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
