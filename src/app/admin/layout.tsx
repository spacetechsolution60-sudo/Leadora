import Link from "next/link";
import { redirect } from "next/navigation";
import { Building2, Home, Shield, Users, ArrowLeft, History } from "lucide-react";
import { getAuthenticatedUser, isPlatformAdmin } from "@/lib/crm/server";
import { Logo } from "@/components/ui/logo";

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getAuthenticatedUser();
  if (!isPlatformAdmin(user.email)) {
    redirect("/");
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-slate-900 text-slate-100 md:flex-row">
      {/* Admin Sidebar */}
      <aside className="flex h-full w-64 shrink-0 flex-col border-r border-slate-800 bg-slate-950 p-4">
        <div className="flex items-center gap-2 pb-6 border-b border-slate-800">
          <Logo className="h-8" />
          <span className="rounded-md bg-purple-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-purple-300">
            Admin
          </span>
        </div>

        <nav className="mt-6 flex flex-col gap-1.5 flex-1">
          <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Platform Management
          </p>

          <Link
            href="/admin"
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800/80 hover:text-white transition"
          >
            <Shield className="h-4 w-4 text-purple-400" />
            Overview
          </Link>

          <Link
            href="/admin/users"
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800/80 hover:text-white transition"
          >
            <Users className="h-4 w-4 text-blue-400" />
            All Users
          </Link>

          <Link
            href="/admin/workspaces"
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800/80 hover:text-white transition"
          >
            <Building2 className="h-4 w-4 text-emerald-400" />
            All Workspaces
          </Link>

          <Link
            href="/admin/audit"
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800/80 hover:text-white transition"
          >
            <History className="h-4 w-4 text-amber-400" />
            System Audit Trail
          </Link>
        </nav>

        <div className="mt-auto border-t border-slate-800 pt-4">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-lg bg-blue-600/20 px-3 py-2 text-xs font-semibold text-blue-300 hover:bg-blue-600/30 transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Return to CRM Workspace
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col overflow-y-auto bg-slate-900 p-6 md:p-8">
        {children}
      </div>
    </div>
  );
}

