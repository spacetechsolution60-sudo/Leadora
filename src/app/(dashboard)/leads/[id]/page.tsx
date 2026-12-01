import Link from "next/link";
import { AlertCircle, ArrowLeft, Mail, Phone, Plus, Trash2 } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { addLeadActivity, deleteLead, updateLead } from "@/lib/crm/postgres-actions";
import { formatINR, formatIndiaDateTime } from "@/lib/formatting";
import { getWorkspaceContext } from "@/lib/crm/server";
import { query } from "@/lib/db";
import { WhatsAppModal } from "@/components/crm/WhatsAppModal";

type Props = { params: Promise<{ id: string }> };
const STATUSES = ["new", "contacted", "qualified", "proposal", "negotiation", "won", "lost"];

export default async function LeadDetailPage({ params }: Props) {
  const [{ membership }, { id }] = await Promise.all([getWorkspaceContext(), params]);
  const [{ rows: leads }, { rows: activities }, { rows: companies }] = await Promise.all([
    query("select * from public.leads where organization_id = $1 and id = $2 limit 1", [membership.organization_id, id]),
    query("select * from public.activities where organization_id = $1 and lead_id = $2 order by created_at desc", [membership.organization_id, id]),
    query("select id, name from public.companies where organization_id = $1 order by name", [membership.organization_id]),
  ]);
  const lead = leads[0] ?? null;

  if (!lead) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center gap-4 text-slate-500">
        <AlertCircle className="h-12 w-12 text-slate-300" />
        <p>Lead not found in this workspace.</p>
        <Link
          href="/leads"
          className="inline-flex h-8 items-center justify-center rounded-lg border border-border bg-background px-3 text-sm text-foreground transition hover:bg-muted"
        >
          Back to leads
        </Link>
      </div>
    );
  }

  const canEdit = membership.role !== "viewer";

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="flex items-center justify-between">
        <Link href="/leads" className="flex items-center gap-2 text-sm text-slate-500 hover:text-blue-700">
          <ArrowLeft className="h-4 w-4" />Back to leads
        </Link>
        {canEdit && (
          <form action={deleteLead}>
            <input type="hidden" name="lead_id" value={lead.id} />
            <Button variant="ghost" size="sm" type="submit" className="text-red-600 hover:bg-red-50 hover:text-red-700 text-xs gap-1.5">
              <Trash2 className="h-3.5 w-3.5" />
              Delete lead
            </Button>
          </form>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar className="h-14 w-14 border">
            <AvatarFallback className="bg-blue-100 text-lg font-bold text-blue-700">
              {lead.name.slice(0, 1).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">{lead.name}</h1>
            <p className="mt-1 text-sm text-slate-500">
              {lead.email || "No email"}{lead.phone ? ` · ${lead.phone}` : ""}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {lead.email && (
            <a
              href={`mailto:${lead.email}`}
              className="inline-flex h-9 items-center justify-center rounded-lg border border-border bg-background px-3 text-sm text-foreground transition hover:bg-muted"
            >
              <Mail className="mr-2 h-4 w-4" />Email
            </a>
          )}
          {lead.phone && (
            <>
              <a
                href={`tel:${lead.phone}`}
                className="inline-flex h-9 items-center justify-center rounded-lg border border-border bg-background px-3 text-sm text-foreground transition hover:bg-muted"
              >
                <Phone className="mr-2 h-4 w-4" />Call
              </a>
              <WhatsAppModal
                phone={lead.phone}
                recipientName={lead.name}
                service={lead.service}
                entityType="lead"
                entityId={lead.id}
                className="inline-flex h-9 items-center justify-center rounded-lg bg-emerald-600 px-3.5 text-sm font-medium text-white transition hover:bg-emerald-700 gap-1.5"
              />
            </>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(320px,0.8fr)]">
        <Card className="border-slate-100 shadow-sm">
          <CardHeader>
            <CardTitle>Lead Details & Pipeline Stage</CardTitle>
            <CardDescription>Update opportunity information, deal value, and status.</CardDescription>
          </CardHeader>
          <CardContent>
            {canEdit ? (
              <form action={updateLead} className="grid gap-4 sm:grid-cols-2">
                <input type="hidden" name="lead_id" value={lead.id} />
                <label className="grid gap-1 text-sm font-medium text-slate-700">
                  Name
                  <Input name="name" defaultValue={lead.name} required maxLength={200} />
                </label>
                <label className="grid gap-1 text-sm font-medium text-slate-700">
                  Email
                  <Input name="email" type="email" defaultValue={lead.email || ""} maxLength={320} />
                </label>
                <label className="grid gap-1 text-sm font-medium text-slate-700">
                  Phone
                  <Input name="phone" placeholder="+91 98765 43210" defaultValue={lead.phone || ""} maxLength={40} />
                </label>
                <label className="grid gap-1 text-sm font-medium text-slate-700">
                  Source
                  <Input name="source" defaultValue={lead.source || ""} maxLength={100} />
                </label>
                <label className="grid gap-1 text-sm font-medium text-slate-700">
                  Product or Service
                  <Input name="service" defaultValue={lead.service || ""} maxLength={160} />
                </label>
                <label className="grid gap-1 text-sm font-medium text-slate-700">
                  Deal value (₹)
                  <Input name="value" type="number" min="0" step="0.01" defaultValue={lead.value ?? 0} />
                </label>
                <label className="grid gap-1 text-sm font-medium text-slate-700">
                  Linked Company
                  <select
                    name="company_id"
                    defaultValue={lead.company_id || ""}
                    className="h-9 rounded-lg border border-input bg-white px-3 text-sm font-normal"
                  >
                    <option value="">No company linked</option>
                    {companies.map((company) => (
                      <option key={company.id} value={company.id}>{company.name}</option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-1 text-sm font-medium text-slate-700">
                  Pipeline Stage
                  <select
                    name="status"
                    defaultValue={lead.status}
                    className="h-9 rounded-lg border border-input bg-white px-3 text-sm font-normal capitalize"
                  >
                    {STATUSES.map((status) => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-1 text-sm font-medium text-slate-700 sm:col-span-2">
                  Notes
                  <textarea
                    name="notes"
                    defaultValue={lead.notes || ""}
                    maxLength={5000}
                    rows={4}
                    className="rounded-lg border border-input bg-white px-3 py-2 text-sm font-normal"
                  />
                </label>
                <Button type="submit" className="w-fit bg-blue-600 hover:bg-blue-700">
                  Save Changes
                </Button>
              </form>
            ) : (
              <dl className="grid gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-slate-500">Stage</dt>
                  <dd className="mt-1 font-medium capitalize">{lead.status}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Deal value</dt>
                  <dd className="mt-1 font-medium">{formatINR(Number(lead.value ?? 0), 2)}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Source</dt>
                  <dd className="mt-1 font-medium">{lead.source || "Manual"}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Service</dt>
                  <dd className="mt-1 font-medium">{lead.service || "—"}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-slate-500">Notes</dt>
                  <dd className="mt-1 whitespace-pre-wrap font-medium">{lead.notes || "—"}</dd>
                </div>
              </dl>
            )}
          </CardContent>
        </Card>

        <Card className="border-slate-100 shadow-sm">
          <CardHeader>
            <CardTitle>Activity & WhatsApp Timeline</CardTitle>
            <CardDescription>Interaction history and notes for this opportunity.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {canEdit && (
              <form action={addLeadActivity} className="flex gap-2">
                <input type="hidden" name="lead_id" value={lead.id} />
                <Input name="body" placeholder="Log call notes or follow-up note..." required maxLength={5000} />
                <Button type="submit" aria-label="Add activity">
                  <Plus className="h-4 w-4" />
                </Button>
              </form>
            )}
            <div className="space-y-4 max-h-[450px] overflow-y-auto">
              {activities.map((activity) => (
                <div key={activity.id} className="border-l-2 border-blue-200 pl-4 py-0.5">
                  <p className="whitespace-pre-wrap text-sm text-slate-700">{activity.body}</p>
                  <p className="mt-1 text-xs text-slate-400">
                    {formatIndiaDateTime(activity.created_at)} · {activity.activity_type.replace("_", " ")}
                  </p>
                </div>
              ))}
              <div className="border-l-2 border-green-200 pl-4 py-0.5">
                <p className="text-sm text-slate-700">Lead created{lead.source ? ` from ${lead.source}` : ""}.</p>
                <p className="mt-1 text-xs text-slate-400">{formatIndiaDateTime(lead.created_at)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
