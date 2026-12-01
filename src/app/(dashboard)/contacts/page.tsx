import Link from "next/link";
import { ContactRound, Phone, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { createContact, deleteContact } from "@/lib/crm/postgres-actions";
import { getWorkspaceContext } from "@/lib/crm/server";
import { query } from "@/lib/db";
import { WhatsAppModal } from "@/components/crm/WhatsAppModal";

export const dynamic = "force-dynamic";

export default async function ContactsPage() {
  const { membership } = await getWorkspaceContext();
  const [{ rows: contacts }, { rows: companies }] = await Promise.all([
    query("select * from public.contacts where organization_id = $1 order by last_name, first_name limit 500", [membership.organization_id]),
    query("select id, name from public.companies where organization_id = $1 order by name", [membership.organization_id]),
  ]);
  const companyNames = new Map(companies.map((company) => [company.id, company.name]));
  const canEdit = membership.role !== "viewer";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Contacts</h1>
          <p className="text-sm text-slate-500">Shared directory of clients, prospects, and partners with one-tap WhatsApp outreach.</p>
        </div>
        <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-semibold text-blue-700">
          {contacts.length} contacts
        </span>
      </div>

      {canEdit && (
        <Card>
          <CardHeader><CardTitle className="text-base">Add a contact</CardTitle></CardHeader>
          <CardContent>
            <form action={createContact} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Input name="first_name" placeholder="First name *" required maxLength={100} />
              <Input name="last_name" placeholder="Last name" maxLength={100} />
              <Input name="email" type="email" placeholder="Email" maxLength={320} />
              <Input name="phone" placeholder="Phone (+91 98765 43210)" maxLength={40} />
              <Input name="title" placeholder="Job title" maxLength={120} />
              <select name="company_id" defaultValue="" className="h-9 rounded-lg border border-input bg-white px-3 text-sm">
                <option value="">No company linked</option>
                {companies.map((company) => (
                  <option key={company.id} value={company.id}>{company.name}</option>
                ))}
              </select>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700">Add contact</Button>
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
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Company</th>
                  <th className="px-6 py-4">Title</th>
                  <th className="px-6 py-4">Email</th>
                  <th className="px-6 py-4">Quick Outreach</th>
                  {canEdit && <th className="px-4 py-4 text-right">Action</th>}
                </tr>
              </thead>
              <tbody>
                {!contacts.length ? (
                  <tr>
                    <td colSpan={canEdit ? 6 : 5} className="px-6 py-12 text-center text-slate-500">
                      <ContactRound className="mx-auto mb-2 h-6 w-6 text-slate-300" />
                      No contacts yet. Create a contact above to start building your directory.
                    </td>
                  </tr>
                ) : (
                  contacts.map((contact) => {
                    const fullName = `${contact.first_name} ${contact.last_name || ""}`.trim();
                    const compName = contact.company_id ? companyNames.get(contact.company_id) : null;
                    return (
                      <tr key={contact.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/60">
                        <td className="px-6 py-4 font-medium text-slate-800">
                          <Link href={`/contacts/${contact.id}`} className="hover:text-blue-600 transition">
                            {fullName}
                          </Link>
                        </td>
                        <td className="px-6 py-4 text-slate-600">
                          {compName ? (
                            <Link href={`/companies/${contact.company_id}`} className="hover:underline text-blue-600">
                              {compName}
                            </Link>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-6 py-4 text-slate-600">{contact.title || "—"}</td>
                        <td className="px-6 py-4 text-slate-600">{contact.email || "—"}</td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            {contact.phone ? (
                              <>
                                <a
                                  href={`tel:${contact.phone}`}
                                  title={`Call ${fullName}`}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100"
                                >
                                  <Phone className="h-3.5 w-3.5" />
                                </a>
                                <WhatsAppModal
                                  phone={contact.phone}
                                  recipientName={fullName}
                                  companyName={compName}
                                  entityType="contact"
                                  entityId={contact.id}
                                />
                              </>
                            ) : (
                              <span className="text-xs text-slate-400">No phone</span>
                            )}
                          </div>
                        </td>
                        {canEdit && (
                          <td className="px-4 py-4 text-right">
                            <form action={deleteContact} className="inline">
                              <input type="hidden" name="contact_id" value={contact.id} />
                              <button
                                type="submit"
                                title="Delete contact"
                                className="text-slate-400 hover:text-red-600 transition p-1"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </form>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
