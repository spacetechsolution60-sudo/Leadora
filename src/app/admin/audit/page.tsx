import { History } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { formatIndiaDateTime } from "@/lib/formatting";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminAuditPage() {
  const { rows: logs } = await query<{
    id: number;
    action: string;
    table_name: string;
    record_id: string | null;
    created_at: string;
    actor_name: string | null;
    org_name: string | null;
  }>(
    `select a.id, a.action, a.table_name, a.record_id, a.created_at,
      u.name as actor_name,
      o.name as org_name
     from public.audit_logs a
     left join public."user" u on u.id = a.actor_id
     left join public.organizations o on o.id = a.organization_id
     order by a.created_at desc limit 100`,
  );

  return (
    <div className="flex flex-col gap-6 max-w-6xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">System Audit Trail</h1>
          <p className="text-sm text-slate-400">Real-time log of data modifications across all workspaces.</p>
        </div>
        <span className="rounded-full bg-amber-500/20 px-3 py-1 text-xs font-semibold text-amber-300">
          Last {logs.length} Events
        </span>
      </div>

      <Card className="border-slate-800 bg-slate-950 text-slate-100 shadow-md">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-900/60 text-xs uppercase text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-6 py-4">Action</th>
                  <th className="px-6 py-4">Workspace</th>
                  <th className="px-6 py-4">Actor</th>
                  <th className="px-6 py-4">Record Ref</th>
                  <th className="px-6 py-4">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {!logs.length ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                      No system logs recorded yet.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-900/40 transition">
                      <td className="px-6 py-4 font-semibold capitalize text-white">
                        <span
                          className={`inline-block rounded-md px-2 py-0.5 text-xs ${
                            log.action === "insert"
                              ? "bg-green-500/20 text-green-300"
                              : log.action === "delete"
                              ? "bg-red-500/20 text-red-300"
                              : "bg-blue-500/20 text-blue-300"
                          }`}
                        >
                          {log.action} {log.table_name}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-slate-300">{log.org_name || "—"}</td>
                      <td className="px-6 py-4 text-slate-300">{log.actor_name || "System User"}</td>
                      <td className="px-6 py-4 font-mono text-xs text-slate-400">
                        {log.record_id ? `${log.record_id.slice(0, 8)}...` : "—"}
                      </td>
                      <td className="px-6 py-4 text-slate-400 text-xs">{formatIndiaDateTime(log.created_at)}</td>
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
