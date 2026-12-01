import Link from "next/link";
import { AlertCircle, ArrowLeft, Mail, Phone, Plus, Trash2 } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { addContactActivity, deleteContact, updateContact } from "@/lib/crm/postgres-actions";
import { formatIndiaDateTime } from "@/lib/formatting";
import { getWorkspaceContext } from "@/lib/crm/server";
import { query } from "@/lib/db";
import { WhatsAppModal } from "@/components/crm/WhatsAppModal";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function ContactDetailPage({ params }: Props) {
  const [{ membership }, { id }] = await Promise.all([getWorkspaceContext(), params]);
  const [{ rows: contacts }, { rows: activities }, { rows: companies }, { rows: linkedLeads }] = await Promise.all([
    query("select * from public.contacts where organization_id = $1 and id = $2 limit 1", [membership.organization_id, id]),
    query("select * from public.activities where organization_id = $1 and contact_id = $2 order by created_at desc", [membership.organization_id, id]),
    query("select id, name from public.companies where organization_id = $1 order by name", [membership.organization_id]),
    query("select id, name, status, value from public.leads where organization_id = $1 and contact_id = $2 order by created_at desc", [membership.organization_id, id]),
  ]);
  const contact = contacts[0] ?? null;

  if (!contact) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center gap-4 text-slate-500">
        <AlertCircle className="h-12 w-12 text-slate-300" />
        <p>Contact not found.</p>
        <Link
          href="/contacts"
          className="inline-flex h-8 items-center justify-center rounded-lg border border-border bg-background px-3 text-sm text-foreground transition hover:bg-muted"
        >
          Back to contacts
        </Link>
      </div>
    );
  }

  const fullName = `${contact.first_name} ${contact.last_name || ""}`.trim();
  const linkedCompany = companies.find((c) => c.id === contact.company_id);
  const canEdit = membership.role !== "viewer";

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="flex items-center justify-between">
        <Link href="/contacts" className="flex items-center gap-2 text-sm text-slate-500 hover:text-blue-700">
          <ArrowLeft className="h-4 w-4" />Back to contacts
        </Link>
        {canEdit && (
          <form action={deleteContact}>
            <input type="hidden" name="contact_id" value={contact.id} />
            <Button variant="ghost" size="sm" type="submit" className="text-red-600 hover:bg-red-50 hover:text-red-700 text-xs gap-1.5">
              <Trash2 className="h-3.5 w-3.5" />
              Delete contact
            </Button>
          </form>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar className="h-14 w-14 border">
            <AvatarFallback className="bg-blue-100 text-lg font-bold text-blue-700">
              {contact.first_name.slice(0, 1).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">{fullName}</h1>
            <p className="mt-1 text-sm text-slate-500">
              {contact.title ? `${contact.title} · ` : ""}
              {linkedCompany ? `${linkedCompany.name} · ` : ""}
              {contact.email || "No email"}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {contact.email && (
            <a
              href={`mailto:${contact.email}`}
              className="inline-flex h-9 items-center justify-center rounded-lg border border-border bg-background px-3 text-sm text-foreground transition hover:bg-muted"
            >
              <Mail className="mr-2 h-4 w-4" />Email
            </a>
          )}
          {contact.phone && (
            <>
              <a
                href={`tel:${contact.phone}`}
                className="inline-flex h-9 items-center justify-center rounded-lg border border-border bg-background px-3 text-sm text-foreground transition hover:bg-muted"
              >
                <Phone className="mr-2 h-4 w-4" />Call
              </a>
              <WhatsAppModal
                phone={contact.phone}
                recipientName={fullName}
                companyName={linkedCompany?.name}
                entityType="contact"
                entityId={contact.id}
                className="inline-flex h-9 items-center justify-center rounded-lg bg-emerald-600 px-3.5 text-sm font-medium text-white transition hover:bg-emerald-700 gap-1.5"
              />
            </>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(320px,0.8fr)]">
        <div className="space-y-6">
          <Card className="border-slate-100 shadow-sm">
            <CardHeader>
              <CardTitle>Contact Information</CardTitle>
              <CardDescription>Update person details, job title, and organization link.</CardDescription>
            </CardHeader>
            <CardContent>
              {canEdit ? (
                <form action={updateContact} className="grid gap-4 sm:grid-cols-2">
                  <input type="hidden" name="contact_id" value={contact.id} />
                  <label className="grid gap-1 text-sm font-medium text-slate-700">
                    First Name
                    <Input name="first_name" defaultValue={contact.first_name} required maxLength={100} />
                  </label>
                  <label className="grid gap-1 text-sm font-medium text-slate-700">
                    Last Name
                    <Input name="last_name" defaultValue={contact.last_name || ""} maxLength={100} />
                  </label>
                  <label className="grid gap-1 text-sm font-medium text-slate-700">
                    Email
                    <Input name="email" type="email" defaultValue={contact.email || ""} maxLength={320} />
                  </label>
                  <label className="grid gap-1 text-sm font-medium text-slate-700">
                    Phone
                    <Input name="phone" placeholder="+91 98765 43210" defaultValue={contact.phone || ""} maxLength={40} />
                  </label>
                  <label className="grid gap-1 text-sm font-medium text-slate-700">
                    Job Title
                    <Input name="title" defaultValue={contact.title || ""} maxLength={120} />
                  </label>
                  <label className="grid gap-1 text-sm font-medium text-slate-700">
                    Company
                    <select
                      name="company_id"
                      defaultValue={contact.company_id || ""}
                      className="h-9 rounded-lg border border-input bg-white px-3 text-sm font-normal"
                    >
                      <option value="">No company linked</option>
                      {companies.map((company) => (
                        <option key={company.id} value={company.id}>{company.name}</option>
                      ))}
                    </select>
                  </label>
                  <Button type="submit" className="w-fit bg-blue-600 hover:bg-blue-700">
                    Save Changes
                  </Button>
                </form>
              ) : (
                <dl className="grid gap-4 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-slate-500">Name</dt>
                    <dd className="mt-1 font-medium">{fullName}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Company</dt>
                    <dd className="mt-1 font-medium">{linkedCompany?.name || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Phone</dt>
                    <dd className="mt-1 font-medium">{contact.phone || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Email</dt>
                    <dd className="mt-1 font-medium">{contact.email || "—"}</dd>
                  </div>
                </dl>
              )}
            </CardContent>
          </Card>

          {/* Linked Leads */}
          <Card className="border-slate-100 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base">Associated Leads ({linkedLeads.length})</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {!linkedLeads.length ? (
                <p className="p-4 text-xs text-slate-500">No leads associated with this contact yet.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {linkedLeads.map((ld) => (
                    <div key={ld.id} className="p-3.5 flex items-center justify-between">
                      <Link href={`/leads/${ld.id}`} className="font-medium text-sm text-blue-600 hover:underline">
                        {ld.name}
                      </Link>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs capitalize text-slate-700">
                        {ld.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Activity Timeline */}
        <Card className="border-slate-100 shadow-sm">
          <CardHeader>
            <CardTitle>Activity & WhatsApp Log</CardTitle>
            <CardDescription>Direct interaction history with this contact.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {canEdit && (
              <form action={addContactActivity} className="flex gap-2">
                <input type="hidden" name="contact_id" value={contact.id} />
                <Input name="body" placeholder="Add interaction or call notes..." required maxLength={5000} />
                <Button type="submit" aria-label="Add note">
                  <Plus className="h-4 w-4" />
                </Button>
              </form>
            )}
            <div className="space-y-4 max-h-[450px] overflow-y-auto">
              {!activities.length ? (
                <p className="text-xs text-slate-400 py-3">No activity recorded yet.</p>
              ) : (
                activities.map((act) => (
                  <div key={act.id} className="border-l-2 border-blue-200 pl-4 py-0.5">
                    <p className="whitespace-pre-wrap text-sm text-slate-700">{act.body}</p>
                    <p className="mt-1 text-xs text-slate-400">
                      {formatIndiaDateTime(act.created_at)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
