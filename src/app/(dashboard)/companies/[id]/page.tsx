import Link from "next/link";
import { AlertCircle, ArrowLeft, Building2, Globe, Mail, Phone, Plus, Trash2, Users } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { addCompanyActivity, deleteCompany, updateCompany } from "@/lib/crm/postgres-actions";
import { formatINR, formatIndiaDateTime } from "@/lib/formatting";
import { getWorkspaceContext } from "@/lib/crm/server";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function CompanyDetailPage({ params }: Props) {
  const [{ membership }, { id }] = await Promise.all([getWorkspaceContext(), params]);
  const [{ rows: companies }, { rows: contacts }, { rows: leads }, { rows: activities }] = await Promise.all([
    query("select * from public.companies where organization_id = $1 and id = $2 limit 1", [membership.organization_id, id]),
    query("select * from public.contacts where organization_id = $1 and company_id = $2 order by last_name", [membership.organization_id, id]),
    query("select * from public.leads where organization_id = $1 and company_id = $2 order by created_at desc", [membership.organization_id, id]),
    query("select * from public.activities where organization_id = $1 and company_id = $2 order by created_at desc", [membership.organization_id, id]),
  ]);
  const company = companies[0] ?? null;

  if (!company) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center gap-4 text-slate-500">
        <AlertCircle className="h-12 w-12 text-slate-300" />
        <p>Company not found.</p>
        <Link
          href="/companies"
          className="inline-flex h-8 items-center justify-center rounded-lg border border-border bg-background px-3 text-sm text-foreground transition hover:bg-muted"
        >
          Back to companies
        </Link>
      </div>
    );
  }

  const canEdit = membership.role !== "viewer";
  const totalPipelineValue = leads.reduce((sum, l) => sum + Number(l.value || 0), 0);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="flex items-center justify-between">
        <Link href="/companies" className="flex items-center gap-2 text-sm text-slate-500 hover:text-blue-700">
          <ArrowLeft className="h-4 w-4" />Back to companies
        </Link>
        {canEdit && (
          <form action={deleteCompany}>
            <input type="hidden" name="company_id" value={company.id} />
            <Button variant="ghost" size="sm" type="submit" className="text-red-600 hover:bg-red-50 hover:text-red-700 text-xs gap-1.5">
              <Trash2 className="h-3.5 w-3.5" />
              Delete company
            </Button>
          </form>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar className="h-14 w-14 border rounded-xl">
            <AvatarFallback className="bg-blue-100 text-lg font-bold text-blue-700 rounded-xl">
              <Building2 className="h-7 w-7" />
            </AvatarFallback>
          </Avatar>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">{company.name}</h1>
            <p className="mt-1 text-sm text-slate-500">
              {company.industry ? `${company.industry} · ` : ""}
              {company.address || "Corporate Account"}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {company.website && (
            <a
              href={company.website}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center justify-center rounded-lg border border-border bg-background px-3 text-sm text-foreground transition hover:bg-muted"
            >
              <Globe className="mr-2 h-4 w-4" />Visit Website
            </a>
          )}
          {company.email && (
            <a
              href={`mailto:${company.email}`}
              className="inline-flex h-9 items-center justify-center rounded-lg border border-border bg-background px-3 text-sm text-foreground transition hover:bg-muted"
            >
              <Mail className="mr-2 h-4 w-4" />Email
            </a>
          )}
          {company.phone && (
            <a
              href={`tel:${company.phone}`}
              className="inline-flex h-9 items-center justify-center rounded-lg border border-border bg-background px-3 text-sm text-foreground transition hover:bg-muted"
            >
              <Phone className="mr-2 h-4 w-4" />Call
            </a>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(320px,0.8fr)]">
        <div className="space-y-6">
          <Card className="border-slate-100 shadow-sm">
            <CardHeader>
              <CardTitle>Company Information</CardTitle>
              <CardDescription>Update corporate details, industry, and contact info.</CardDescription>
            </CardHeader>
            <CardContent>
              {canEdit ? (
                <form action={updateCompany} className="grid gap-4 sm:grid-cols-2">
                  <input type="hidden" name="company_id" value={company.id} />
                  <label className="grid gap-1 text-sm font-medium text-slate-700">
                    Company Name
                    <Input name="name" defaultValue={company.name} required maxLength={200} />
                  </label>
                  <label className="grid gap-1 text-sm font-medium text-slate-700">
                    Industry
                    <Input name="industry" defaultValue={company.industry || ""} maxLength={120} />
                  </label>
                  <label className="grid gap-1 text-sm font-medium text-slate-700">
                    Website URL
                    <Input name="website" type="url" defaultValue={company.website || ""} maxLength={255} />
                  </label>
                  <label className="grid gap-1 text-sm font-medium text-slate-700">
                    Phone
                    <Input name="phone" defaultValue={company.phone || ""} maxLength={40} />
                  </label>
                  <label className="grid gap-1 text-sm font-medium text-slate-700">
                    Email
                    <Input name="email" type="email" defaultValue={company.email || ""} maxLength={320} />
                  </label>
                  <label className="grid gap-1 text-sm font-medium text-slate-700">
                    Office Address
                    <Input name="address" defaultValue={company.address || ""} maxLength={500} />
                  </label>
                  <Button type="submit" className="w-fit bg-blue-600 hover:bg-blue-700">
                    Save Changes
                  </Button>
                </form>
              ) : (
                <dl className="grid gap-4 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-slate-500">Industry</dt>
                    <dd className="mt-1 font-medium">{company.industry || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Website</dt>
                    <dd className="mt-1 font-medium">{company.website || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Phone</dt>
                    <dd className="mt-1 font-medium">{company.phone || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Email</dt>
                    <dd className="mt-1 font-medium">{company.email || "—"}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-slate-500">Address</dt>
                    <dd className="mt-1 font-medium">{company.address || "—"}</dd>
                  </div>
                </dl>
              )}
            </CardContent>
          </Card>

          {/* Associated Contacts */}
          <Card className="border-slate-100 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="h-4 w-4 text-blue-600" />
                Key Stakeholders & Contacts ({contacts.length})
              </CardTitle>
              <Link href="/contacts" className="text-xs text-blue-600 font-semibold hover:underline">
                + Add Contact
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              {!contacts.length ? (
                <p className="p-4 text-xs text-slate-500">No contacts linked to this company yet.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {contacts.map((c) => (
                    <div key={c.id} className="p-3.5 flex items-center justify-between">
                      <div>
                        <Link href={`/contacts/${c.id}`} className="font-medium text-sm text-slate-800 hover:text-blue-600">
                          {c.first_name} {c.last_name || ""}
                        </Link>
                        <p className="text-xs text-slate-400">{c.title || c.email || c.phone || "Member"}</p>
                      </div>
                      {c.phone && <a href={`tel:${c.phone}`} className="text-xs text-slate-500 hover:text-blue-600">{c.phone}</a>}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Associated Leads / Deals */}
          <Card className="border-slate-100 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle className="text-base">Opportunities & Pipeline ({leads.length})</CardTitle>
                <CardDescription>Total active deal value: {formatINR(totalPipelineValue)}</CardDescription>
              </div>
              <Link href="/leads" className="text-xs text-blue-600 font-semibold hover:underline">
                + Add Lead
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              {!leads.length ? (
                <p className="p-4 text-xs text-slate-500">No leads associated with this company yet.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {leads.map((ld) => (
                    <div key={ld.id} className="p-3.5 flex items-center justify-between">
                      <div>
                        <Link href={`/leads/${ld.id}`} className="font-medium text-sm text-blue-600 hover:underline">
                          {ld.name}
                        </Link>
                        <p className="text-xs text-slate-400">{ld.service || "Direct"}</p>
                      </div>
                      <div className="text-right">
                        <span className="font-semibold text-sm text-slate-800 block">
                          {formatINR(Number(ld.value || 0))}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] capitalize text-slate-700">
                          {ld.status}
                        </span>
                      </div>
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
            <CardTitle>Account Activity History</CardTitle>
            <CardDescription>Meeting notes and updates for this account.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {canEdit && (
              <form action={addCompanyActivity} className="flex gap-2">
                <input type="hidden" name="company_id" value={company.id} />
                <Input name="body" placeholder="Log account notes or update..." required maxLength={5000} />
                <Button type="submit" aria-label="Add note">
                  <Plus className="h-4 w-4" />
                </Button>
              </form>
            )}
            <div className="space-y-4 max-h-[450px] overflow-y-auto">
              {!activities.length ? (
                <p className="text-xs text-slate-400 py-3">No activity recorded for this company yet.</p>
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
