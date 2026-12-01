import { UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getWorkspaceContext } from "@/lib/crm/server";
import { formatIndiaDate } from "@/lib/formatting";
import { createWorkspaceInvitation, updateMemberRole } from "@/lib/crm/postgres-actions";
import { query } from "@/lib/db";

type Props = { searchParams: Promise<{ invite?: string; email?: string }> };
const ROLES = ["admin", "manager", "sales", "marketing", "viewer"];

export default async function TeamPage({ searchParams }: Props) {
  const [{ user, membership }, params] = await Promise.all([getWorkspaceContext(), searchParams]);
  const { rows: members } = await query(
    `select wm.id, wm.user_id, wm.role, wm.created_at, u.name as full_name
     from public.workspace_members wm join public."user" u on u.id = wm.user_id
     where wm.organization_id = $1 order by wm.created_at`,
    [membership.organization_id],
  );
  const canManageTeam = ["owner", "admin"].includes(membership.role);
  const inviteUrl = params.invite ? `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/signup?invite=${encodeURIComponent(params.invite)}` : null;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Team & access</h1>
        <p className="text-sm text-slate-500">Invite teammates and manage workspace permissions.</p>
      </div>
      {inviteUrl && <Card className="border-blue-200 bg-blue-50/60">
        <CardContent className="p-5">
          <p className="font-semibold text-blue-900">Invitation created for {params.email || "your teammate"}</p>
          <p className="mt-1 text-sm text-blue-800">Share this link with the invited person. It expires in seven days and can only be used with the invited email address.</p>
          <a className="mt-3 block break-all rounded-lg bg-white p-3 text-sm text-blue-700 underline" href={inviteUrl}>{inviteUrl}</a>
        </CardContent>
      </Card>}
      {canManageTeam && <Card>
        <CardHeader><CardTitle className="text-base">Invite a teammate</CardTitle></CardHeader>
        <CardContent>
          <form action={createWorkspaceInvitation} className="grid gap-3 sm:grid-cols-[1fr_200px_auto]">
            <Input name="email" type="email" placeholder="name@company.com" required maxLength={320} />
            <select name="role" defaultValue="sales" className="h-9 rounded-lg border border-input bg-white px-3 text-sm">
              {ROLES.filter((role) => membership.role === "owner" || role !== "admin").map((role) => <option key={role} value={role}>{role[0].toUpperCase() + role.slice(1)}</option>)}
            </select>
            <Button type="submit" className="bg-blue-600 hover:bg-blue-700">Create invite link</Button>
          </form>
          <p className="mt-2 text-xs text-slate-500">The link is shown once after creation. Share it directly; invitation email delivery is not configured.</p>
        </CardContent>
      </Card>}
      <Card className="border-slate-100 shadow-sm">
        <CardHeader><CardTitle className="text-base">Workspace members <span className="ml-1 text-sm font-normal text-slate-500">({members.length})</span></CardTitle></CardHeader>
        <CardContent className="p-0">
          {!members.length ? <div className="p-10 text-center text-slate-500"><UsersRound className="mx-auto mb-2 h-7 w-7 text-slate-300" />No workspace members found.</div> :
            <div className="divide-y divide-slate-100">
              {members.map((member) => {
                const isOwner = member.role === "owner";
                const isSelf = member.user_id === user.id;
                return <div key={member.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <p className="font-medium text-slate-800">{member.full_name || "Team member"} {isSelf && <span className="text-xs font-normal text-slate-400">(you)</span>}</p>
                    <p className="mt-1 text-xs capitalize text-slate-500">{member.role} · joined {formatIndiaDate(member.created_at)}</p>
                  </div>
                  {canManageTeam && !isOwner && !isSelf ? <form action={updateMemberRole} className="flex items-center gap-2">
                    <input type="hidden" name="member_id" value={member.id} />
                    <select name="role" defaultValue={member.role} className="h-8 rounded-lg border border-input bg-white px-2 text-sm">
                      {ROLES.filter((role) => membership.role === "owner" || role !== "admin").map((role) => <option key={role} value={role}>{role}</option>)}
                    </select>
                    <Button type="submit" variant="outline" size="sm">Save</Button>
                  </form> : <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium capitalize text-slate-600">{member.role}</span>}
                </div>;
              })}
            </div>}
        </CardContent>
      </Card>
    </div>
  );
}
