import { Building2, Plus, Trash2, KeyRound } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatIndiaDateTime } from "@/lib/formatting";
import { query } from "@/lib/db";
import { BUSINESS_TYPES } from "@/lib/crm/types";
import { adminCreateCompanyWithLogin, adminDeleteWorkspace } from "@/lib/crm/admin-actions";

export const dynamic = "force-dynamic";

export default async function AdminWorkspacesPage() {
  const { rows: workspaces } = await query<{
    id: string;
    name: string;
    business_type: string;
    created_at: string;
    members_count: number;
    leads_count: number;
  }>(
    `select o.id, o.name, coalesce(o.business_type, 'general') as business_type, o.created_at,
      (select count(*)::int from public.workspace_members where organization_id = o.id) as members_count,
      (select count(*)::int from public.leads where organization_id = o.id) as leads_count
     from public.organizations o
     order by o.created_at desc`,
  );

  const btLabels = Object.fromEntries(BUSINESS_TYPES.map((b) => [b.value, b.label]));

  return (
    <div className="flex flex-col gap-6 max-w-6xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Platform Workspaces & Company Registration</h1>
          <p className="text-sm text-slate-400">
            Register new company tenants with their own Admin Login ID & Password, or manage existing workspaces.
          </p>
        </div>
        <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300">
          {workspaces.length} Companies
        </span>
      </div>

      {/* Register New Company + Admin Login Form */}
      <Card className="border-slate-800 bg-slate-950 text-slate-100 shadow-md">
        <CardHeader className="border-b border-slate-800 pb-4">
          <CardTitle className="text-base font-bold flex items-center gap-2 text-white">
            <KeyRound className="h-4 w-4 text-purple-400" />
            Register Company & Create Admin Login
          </CardTitle>
          <CardDescription className="text-xs text-slate-400">
            Provision a new business workspace (Software, Travels, Medical, Interiors, E-Commerce) and generate its owner login credentials.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-5">
          <form action={adminCreateCompanyWithLogin} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 items-end">
            <div className="space-y-1.5">
              <Label htmlFor="company_name" className="text-xs text-slate-300">Company Name *</Label>
              <Input
                id="company_name"
                name="company_name"
                required
                placeholder="e.g. Spacetec Solution"
                className="bg-slate-900 border-slate-700 text-white text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="business_type" className="text-xs text-slate-300">Industry / Type *</Label>
              <select
                id="business_type"
                name="business_type"
                defaultValue="software"
                className="h-8 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 text-xs text-white focus:outline-none"
              >
                {BUSINESS_TYPES.map((bt) => (
                  <option key={bt.value} value={bt.value}>
                    {bt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin_name" className="text-xs text-slate-300">Admin Name *</Label>
              <Input
                id="admin_name"
                name="admin_name"
                required
                placeholder="Company Owner Name"
                className="bg-slate-900 border-slate-700 text-white text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin_email" className="text-xs text-slate-300">Admin Login Email *</Label>
              <Input
                id="admin_email"
                name="admin_email"
                type="email"
                required
                placeholder="owner@company.com"
                className="bg-slate-900 border-slate-700 text-white text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin_password" className="text-xs text-slate-300">Password (min 10 chars) *</Label>
              <div className="flex gap-2">
                <Input
                  id="admin_password"
                  name="admin_password"
                  type="password"
                  minLength={10}
                  required
                  placeholder="••••••••••"
                  className="bg-slate-900 border-slate-700 text-white text-xs"
                />
                <Button type="submit" size="sm" className="bg-purple-600 hover:bg-purple-700 text-white text-xs shrink-0">
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  Create
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Workspaces Table */}
      <Card className="border-slate-800 bg-slate-950 text-slate-100 shadow-md">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-900/60 text-xs uppercase text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-6 py-4">Company Name</th>
                  <th className="px-6 py-4">Industry</th>
                  <th className="px-6 py-4">Members</th>
                  <th className="px-6 py-4">Total Leads</th>
                  <th className="px-6 py-4">Created Date</th>
                  <th className="px-6 py-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {workspaces.map((ws) => (
                  <tr key={ws.id} className="hover:bg-slate-900/40 transition">
                    <td className="px-6 py-4 font-semibold text-white">
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-emerald-400 shrink-0" />
                        <div>
                          <p>{ws.name}</p>
                          <p className="font-mono text-[10px] text-slate-500 font-normal">{ws.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-300">
                      <span className="rounded-md bg-slate-800 px-2 py-1">
                        {btLabels[ws.business_type] || ws.business_type}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-300">{ws.members_count} members</td>
                    <td className="px-6 py-4 text-slate-300">{ws.leads_count} leads</td>
                    <td className="px-6 py-4 text-slate-400 text-xs">{formatIndiaDateTime(ws.created_at)}</td>
                    <td className="px-6 py-4 text-right">
                      <form action={adminDeleteWorkspace.bind(null, ws.id)}>
                        <Button
                          type="submit"
                          variant="ghost"
                          size="sm"
                          className="text-xs text-rose-400 hover:bg-rose-950/50 hover:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5 mr-1" />
                          Remove
                        </Button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
