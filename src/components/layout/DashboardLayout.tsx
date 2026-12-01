import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { getWorkspaceContext } from "@/lib/crm/server";

export async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { organization } = await getWorkspaceContext();

  return (
    <div className="relative flex h-dvh flex-col overflow-hidden bg-linear-to-br from-slate-50 via-blue-50/40 to-indigo-50/50 md:flex-row">
      {/* Subtle Ambient Glass Orbs */}
      <div className="pointer-events-none fixed -top-32 -left-32 h-96 w-96 rounded-full bg-blue-400/15 blur-3xl print:hidden" />
      <div className="pointer-events-none fixed top-1/3 -right-32 h-96 w-96 rounded-full bg-indigo-400/15 blur-3xl print:hidden" />
      <div className="pointer-events-none fixed -bottom-32 left-1/3 h-80 w-80 rounded-full bg-emerald-400/10 blur-3xl print:hidden" />

      <Sidebar businessType={organization.business_type} />
      <div className="relative z-10 flex flex-1 flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto overflow-x-hidden p-3 sm:p-5 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
