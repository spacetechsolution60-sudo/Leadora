import { Building2, CircleDollarSign, Shield, Users, UserCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatINR, formatIndiaDateTime } from "@/lib/formatting";
import { query } from "@/lib/db";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const [{ rows: stats }, { rows: recentUsers }, { rows: recentOrgs }] = await Promise.all([
    query<{
      total_users: number;
      total_orgs: number;
      total_leads: number;
      total_pipeline: number;
    }>(
      `select
        (select count(*)::int from public."user") as total_users,
        (select count(*)::int from public.organizations) as total_orgs,
        (select count(*)::int from public.leads) as total_leads,
        coalesce((select sum(value)::float8 from public.leads), 0)::float8 as total_pipeline`,
    ),
    query<{
      id: string;
      name: string;
      email: string;
      createdAt: string;
    }>(
      `select id, name, email, "createdAt" from public."user" order by "createdAt" desc limit 6`,
    ),
    query<{
      id: string;
      name: string;
      created_at: string;
      member_count: number;
    }>(
      `select o.id, o.name, o.created_at,
        (select count(*)::int from public.workspace_members where organization_id = o.id) as member_count
       from public.organizations o
       order by o.created_at desc limit 6`,
    ),
  ]);

  const stat = stats[0] || { total_users: 0, total_orgs: 0, total_leads: 0, total_pipeline: 0 };

  const cards = [
    { title: "Total Users", value: stat.total_users.toLocaleString("en-IN"), icon: Users, color: "text-blue-400 bg-blue-500/10" },
    { title: "Total Workspaces", value: stat.total_orgs.toLocaleString("en-IN"), icon: Building2, color: "text-emerald-400 bg-emerald-500/10" },
    { title: "Leads Across Platform", value: stat.total_leads.toLocaleString("en-IN"), icon: UserCheck, color: "text-amber-400 bg-amber-500/10" },
    { title: "Platform Pipeline Value", value: formatINR(Number(stat.total_pipeline || 0)), icon: CircleDollarSign, color: "text-purple-400 bg-purple-500/10" },
  ];

  return (
    <div className="flex flex-col gap-6 max-w-6xl">
      <div>
        <div className="flex items-center gap-2">
          <Shield className="h-6 w-6 text-purple-400" />
          <h1 className="text-2xl font-bold tracking-tight text-white">Platform Admin Console</h1>
        </div>
        <p className="mt-1 text-sm text-slate-400">
          Global overview of all users, tenants, and operations across the Leadora infrastructure.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <Card key={c.title} className="border-slate-800 bg-slate-950 text-slate-100 shadow-md">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{c.title}</CardTitle>
              <span className={`p-2 rounded-lg ${c.color}`}><c.icon className="h-4 w-4" /></span>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-white tabular-nums">{c.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Users */}
        <Card className="border-slate-800 bg-slate-950 text-slate-100 shadow-md">
          <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-slate-800">
            <CardTitle className="text-sm font-semibold text-white">Recent User Signups</CardTitle>
            <Link href="/admin/users" className="text-xs font-semibold text-purple-400 hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-slate-800">
              {recentUsers.map((u) => (
                <div key={u.id} className="p-3.5 flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm text-white">{u.name}</p>
                    <p className="text-xs text-slate-400">{u.email}</p>
                  </div>
                  <span className="text-xs text-slate-500">
                    {formatIndiaDateTime(u.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Recent Workspaces */}
        <Card className="border-slate-800 bg-slate-950 text-slate-100 shadow-md">
          <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-slate-800">
            <CardTitle className="text-sm font-semibold text-white">Recent Workspaces</CardTitle>
            <Link href="/admin/workspaces" className="text-xs font-semibold text-purple-400 hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-slate-800">
              {recentOrgs.map((o) => (
                <div key={o.id} className="p-3.5 flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm text-white">{o.name}</p>
                    <p className="text-xs text-slate-400">{o.member_count} active members</p>
                  </div>
                  <span className="text-xs text-slate-500">
                    {formatIndiaDateTime(o.created_at)}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
