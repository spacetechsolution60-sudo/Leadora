import { Users, Mail, CheckCircle, Clock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { formatIndiaDateTime } from "@/lib/formatting";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const { rows: users } = await query<{
    id: string;
    name: string;
    email: string;
    emailVerified: boolean;
    createdAt: string;
    workspaces: string;
  }>(
    `select u.id, u.name, u.email, u."emailVerified", u."createdAt",
      coalesce((
        select string_agg(o.name, ', ')
        from public.workspace_members wm
        join public.organizations o on o.id = wm.organization_id
        where wm.user_id = u.id
      ), 'None') as workspaces
     from public."user" u
     order by u."createdAt" desc`,
  );

  return (
    <div className="flex flex-col gap-6 max-w-6xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Platform Users</h1>
          <p className="text-sm text-slate-400">All registered user accounts across every tenant.</p>
        </div>
        <span className="rounded-full bg-blue-500/20 px-3 py-1 text-xs font-semibold text-blue-300">
          {users.length} Registered Users
        </span>
      </div>

      <Card className="border-slate-800 bg-slate-950 text-slate-100 shadow-md">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-900/60 text-xs uppercase text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-6 py-4">User</th>
                  <th className="px-6 py-4">Email</th>
                  <th className="px-6 py-4">Workspaces</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Signed Up</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-900/40 transition">
                    <td className="px-6 py-4 font-semibold text-white">{u.name}</td>
                    <td className="px-6 py-4 text-slate-300">{u.email}</td>
                    <td className="px-6 py-4 text-slate-400 text-xs">{u.workspaces}</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-400">
                        <CheckCircle className="h-3 w-3" /> Active
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-400 text-xs">{formatIndiaDateTime(u.createdAt)}</td>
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
