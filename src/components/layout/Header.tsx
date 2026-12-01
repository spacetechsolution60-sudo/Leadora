import { Search } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { logout } from "@/app/(auth)/login/actions";
import { getWorkspaceContext, isPlatformAdmin } from "@/lib/crm/server";
import { WorkspaceSwitcher } from "./WorkspaceSwitcher";

export async function Header() {
  const { user, membership, organization, userOrganizations } = await getWorkspaceContext();
  const userName = user.name || user.email?.split("@")[0] || "User";
  const adminAccess = isPlatformAdmin(user.email);

  return (
    <header className="relative z-20 flex min-h-14 shrink-0 items-center justify-between gap-3 border-b border-white/60 bg-white/70 backdrop-blur-xl px-3 py-2 shadow-[0_2px_16px_rgba(15,23,42,0.03)] sm:h-16 sm:px-6 print:hidden">
      <form action="/leads" className="relative w-full max-w-xs sm:max-w-md">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          name="q"
          type="search"
          placeholder="Search leads, phone, email..."
          className="w-full border-none bg-muted/50 pl-9 text-xs focus-visible:ring-1 sm:text-sm"
        />
        <button type="submit" className="sr-only">Search leads</button>
      </form>

      <div className="ml-auto flex items-center gap-2 sm:gap-4">
        {/* Workspace / Company Switcher */}
        <WorkspaceSwitcher
          currentOrgId={organization.id}
          currentOrgName={organization.name}
          role={membership.role}
          organizations={userOrganizations}
          isPlatformAdmin={adminAccess}
        />

        <div className="flex items-center gap-2.5 pl-1 sm:pl-2 border-l border-slate-200">
          <Avatar className="h-8 w-8 shrink-0 border">
            <AvatarFallback className="bg-blue-100 text-blue-700 text-xs font-semibold">
              {userName.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <span className="hidden max-w-28 truncate text-sm font-medium md:block">
            {userName}
          </span>
          <form action={logout}>
            <Button type="submit" variant="ghost" size="sm" className="text-xs text-slate-500 hover:text-red-600 px-2 sm:px-3">
              Sign out
            </Button>
          </form>
        </div>
      </div>
    </header>
  );
}
