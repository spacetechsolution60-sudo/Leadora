import Link from "next/link";
import { redirect } from "next/navigation";
import { Building2, ArrowLeft } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/ui/logo";
import { query } from "@/lib/db";
import { getAuthenticatedUser } from "@/lib/crm/server";
import { createWorkspace } from "@/lib/crm/workspace-actions";
import { BUSINESS_TYPES } from "@/lib/crm/types";

export const dynamic = "force-dynamic";

export default async function OnboardingPage(props: { searchParams?: Promise<{ new?: string }> }) {
  const searchParams = await props.searchParams;
  const isCreatingNew = searchParams?.new === "true";
  const user = await getAuthenticatedUser();
  const { rowCount } = await query(
    "select 1 from public.workspace_members where user_id = $1 limit 1",
    [user.id],
  );
  if (rowCount && !isCreatingNew) redirect("/");

  return (
    <div className="glass-auth-bg relative flex min-h-screen w-full items-center justify-center overflow-hidden p-4">
      {/* Ambient Glowing Orbs */}
      <div className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-blue-500/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-purple-500/25 blur-3xl" />

      <div className="relative z-10 w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/25 bg-white/10 shadow-lg backdrop-blur-xl">
            <Logo showText={false} className="h-9 w-9" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">
            {isCreatingNew ? "Create New Company" : "Register Your Company"}
          </h1>
          <p className="mt-1.5 text-sm text-blue-100/80">
            Set up your company workspace for CRM, ERP, Invoicing, Inventory & Operations.
          </p>
        </div>

        <div className="rounded-3xl border border-white/20 bg-white/12 p-6 sm:p-8 shadow-[0_24px_60px_rgba(0,0,0,0.35)] backdrop-blur-2xl text-white">
          <form className="grid gap-4" action={createWorkspace}>
            <div className="grid gap-1.5">
              <Label htmlFor="workspace_name" className="text-xs font-medium text-blue-100">
                Company or Business Name *
              </Label>
              <div className="relative">
                <Building2 className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-blue-200/70" />
                <Input
                  id="workspace_name"
                  name="workspace_name"
                  placeholder="e.g. Spacetec Solution"
                  required
                  minLength={2}
                  maxLength={120}
                  className="h-10 rounded-xl border-white/20 bg-white/10 pl-9 text-sm text-white placeholder:text-blue-200/50"
                />
              </div>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="business_type" className="text-xs font-medium text-blue-100">
                Business Industry / Category *
              </Label>
              <select
                id="business_type"
                name="business_type"
                defaultValue="software"
                className="h-10 w-full rounded-xl border border-white/20 bg-slate-900/80 px-3 text-sm text-white focus:outline-none"
              >
                {BUSINESS_TYPES.map((bt) => (
                  <option key={bt.value} value={bt.value} className="bg-slate-900 text-white">
                    {bt.label}
                  </option>
                ))}
              </select>
            </div>

            <Button
              type="submit"
              className="mt-2 h-10 w-full rounded-xl bg-linear-to-r from-blue-500 to-indigo-500 text-sm font-semibold text-white shadow-lg shadow-blue-900/30 hover:from-blue-400 hover:to-indigo-400 transition"
            >
              Create Company Workspace
            </Button>
          </form>

          {isCreatingNew && (
            <div className="mt-5 border-t border-white/15 pt-4 text-center">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-100/80 hover:text-white transition"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Dashboard
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
