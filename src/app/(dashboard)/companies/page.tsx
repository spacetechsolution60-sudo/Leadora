import Link from "next/link";
import { Building2, Trash2, Globe, Phone, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { createCompany, deleteCompany } from "@/lib/crm/postgres-actions";
import { formatIndiaDate } from "@/lib/formatting";
import { query } from "@/lib/db";
import { getWorkspaceContext } from "@/lib/crm/server";

export const dynamic = "force-dynamic";

export default async function CompaniesPage() {
  const { membership } = await getWorkspaceContext();
  const { rows: companies } = await query(
    `select c.*,
      (select count(*)::int from public.contacts where company_id = c.id) as contact_count,
      (select count(*)::int from public.leads where company_id = c.id) as lead_count
     from public.companies c
     where c.organization_id = $1
     order by c.name limit 500`,
    [membership.organization_id],
  );

  const canEdit = membership.role !== "viewer";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Companies & Accounts</h1>
          <p className="text-sm text-slate-500">Corporate client accounts, linked key stakeholders, and revenue pipelines.</p>
        </div>
        <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-semibold text-blue-700">
          {companies.length} companies
        </span>
      </div>

      {canEdit && (
        <Card>
          <CardHeader><CardTitle className="text-base">Add a company</CardTitle></CardHeader>
          <CardContent>
            <form action={createCompany} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Input name="name" placeholder="Company name *" required maxLength={200} />
              <Input name="website" type="url" placeholder="Website (https://...)" maxLength={255} />
              <Input name="industry" placeholder="Industry" maxLength={120} />
              <Input name="phone" placeholder="Phone (+91 98765 43210)" maxLength={40} />
              <Input name="email" type="email" placeholder="Company email" maxLength={320} />
              <Input name="address" placeholder="Office address / City" maxLength={500} />
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700">Add company</Button>
            </form>
          </CardContent>
        </Card>
      )}

      <Card className="border-slate-100 shadow-sm">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-4">Company</th>
                  <th className="px-6 py-4">Industry</th>
                  <th className="px-6 py-4">Contacts / Deals</th>
                  <th className="px-6 py-4">Website</th>
                  <th className="px-6 py-4">Added</th>
                  {canEdit && <th className="px-4 py-4 text-right">Action</th>}
                </tr>
              </thead>
              <tbody>
                {!companies.length ? (
                  <tr>
                    <td colSpan={canEdit ? 6 : 5} className="px-6 py-12 text-center text-slate-500">
                      <Building2 className="mx-auto mb-2 h-6 w-6 text-slate-300" />
                      No companies yet. Add an account above to get started.
                    </td>
                  </tr>
                ) : (
                  companies.map((company) => (
                    <tr key={company.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/60">
                      <td className="px-6 py-4 font-medium text-slate-800">
                        <Link href={`/companies/${company.id}`} className="hover:text-blue-600 transition">
                          {company.name}
                        </Link>
                      </td>
                      <td className="px-6 py-4 text-slate-600">{company.industry || "—"}</td>
                      <td className="px-6 py-4 text-slate-600 text-xs">
                        <span className="font-semibold text-slate-800">{company.contact_count}</span> contacts ·{" "}
                        <span className="font-semibold text-slate-800">{company.lead_count}</span> leads
                      </td>
                      <td className="px-6 py-4 text-blue-700 text-xs">
                        {company.website ? (
                          <a href={company.website} target="_blank" rel="noreferrer" className="hover:underline flex items-center gap-1">
                            <Globe className="h-3.5 w-3.5 text-slate-400" />
                            {company.website.replace(/^https?:\/\//, "")}
                          </a>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-6 py-4 text-slate-500 text-xs">{formatIndiaDate(company.created_at)}</td>
                      {canEdit && (
                        <td className="px-4 py-4 text-right">
                          <form action={deleteCompany} className="inline">
                            <input type="hidden" name="company_id" value={company.id} />
                            <button
                              type="submit"
                              title="Delete company"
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
