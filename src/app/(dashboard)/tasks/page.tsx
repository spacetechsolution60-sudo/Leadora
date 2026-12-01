import { CalendarClock, CheckCircle2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { createTask, deleteTask, updateTaskStatus } from "@/lib/crm/postgres-actions";
import { formatIndiaDateTime } from "@/lib/formatting";
import { getWorkspaceContext } from "@/lib/crm/server";
import { query } from "@/lib/db";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function TasksPage() {
  const { membership } = await getWorkspaceContext();
  const [{ rows: tasks }, { rows: leads }] = await Promise.all([
    query(
      `select t.*, l.name as lead_name from public.tasks t
       left join public.leads l on l.id = t.lead_id
       where t.organization_id = $1 order by t.due_at asc nulls last limit 500`,
      [membership.organization_id],
    ),
    query("select id, name from public.leads where organization_id = $1 order by name limit 500", [membership.organization_id]),
  ]);
  const canEdit = membership.role !== "viewer";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Tasks & Smart Follow-ups</h1>
          <p className="text-sm text-slate-500">Never miss a follow-up, client call, or scheduled meeting.</p>
        </div>
        <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-semibold text-blue-700">
          {tasks.filter((t) => t.status !== "completed" && t.status !== "cancelled").length} open tasks
        </span>
      </div>

      {canEdit && (
        <Card>
          <CardHeader><CardTitle className="text-base">Create a task / follow-up reminder</CardTitle></CardHeader>
          <CardContent>
            <form action={createTask} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <Input name="title" placeholder="Follow-up title *" required maxLength={200} />
              <Input name="description" placeholder="Notes / details" maxLength={2000} />
              <Input name="due_at" type="datetime-local" />
              <select name="priority" defaultValue="normal" className="h-9 rounded-lg border border-input bg-white px-3 text-sm">
                <option value="low">Low priority</option>
                <option value="normal">Normal priority</option>
                <option value="high">High priority</option>
                <option value="urgent">Urgent priority</option>
              </select>
              <select name="lead_id" defaultValue="" className="h-9 rounded-lg border border-input bg-white px-3 text-sm">
                <option value="">No linked lead</option>
                {leads.map((lead) => (
                  <option key={lead.id} value={lead.id}>{lead.name}</option>
                ))}
              </select>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700 lg:col-span-5 w-fit">
                Add Task
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <Card className="border-slate-100 shadow-sm">
        <CardContent className="p-0">
          {!tasks.length ? (
            <div className="px-6 py-14 text-center text-slate-500">
              <CalendarClock className="mx-auto mb-2 h-7 w-7 text-slate-300" />
              No follow-ups scheduled yet. Add your first task above.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {tasks.map((task) => {
                const overdue =
                  task.due_at &&
                  new Date(task.due_at).getTime() < new Date().getTime() &&
                  task.status !== "completed" &&
                  task.status !== "cancelled";

                return (
                  <div key={task.id} className="flex flex-wrap items-center justify-between gap-4 p-4 hover:bg-slate-50/60 transition">
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                          task.status === "completed"
                            ? "bg-green-100 text-green-700"
                            : overdue
                            ? "bg-red-100 text-red-700"
                            : "bg-blue-100 text-blue-700"
                        }`}
                      >
                        {task.status === "completed" ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          <CalendarClock className="h-4 w-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className={`font-medium ${task.status === "completed" ? "text-slate-400 line-through" : "text-slate-800"}`}>
                          {task.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {task.description || "No description"}
                          {task.lead_id && (
                            <>
                              {" · "}
                              <Link href={`/leads/${task.lead_id}`} className="text-blue-600 hover:underline font-medium">
                                {task.lead_name || "Linked Lead"}
                              </Link>
                            </>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className={`text-xs font-semibold capitalize ${overdue ? "text-red-600" : "text-slate-500"}`}>
                        {task.due_at ? (overdue ? `Overdue · ${formatIndiaDateTime(task.due_at)}` : formatIndiaDateTime(task.due_at)) : "No due date"}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                          task.priority === "urgent"
                            ? "bg-red-100 text-red-700"
                            : task.priority === "high"
                            ? "bg-orange-100 text-orange-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {task.priority}
                      </span>

                      {canEdit && (
                        <div className="flex items-center gap-2">
                          <form action={updateTaskStatus}>
                            <input type="hidden" name="task_id" value={task.id} />
                            <input
                              type="hidden"
                              name="status"
                              value={task.status === "completed" ? "open" : "completed"}
                            />
                            <Button type="submit" variant="outline" size="sm" className="text-xs h-7">
                              {task.status === "completed" ? "Reopen" : "Complete"}
                            </Button>
                          </form>
                          <form action={deleteTask}>
                            <input type="hidden" name="task_id" value={task.id} />
                            <button
                              type="submit"
                              title="Delete task"
                              className="text-slate-400 hover:text-red-600 transition p-1"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </form>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
