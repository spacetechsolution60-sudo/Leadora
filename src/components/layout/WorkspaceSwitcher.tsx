"use client";

import { useTransition } from "react";
import { Building2, Check, ChevronDown, Plus, Shield } from "lucide-react";
import Link from "next/link";
import { switchWorkspace } from "@/lib/crm/workspace-actions";
import type { WorkspaceOrg } from "@/lib/crm/types";

interface WorkspaceSwitcherProps {
  currentOrgId: string;
  currentOrgName: string;
  role: string;
  organizations: WorkspaceOrg[];
  isPlatformAdmin?: boolean;
}

export function WorkspaceSwitcher({
  currentOrgId,
  currentOrgName,
  role,
  organizations,
  isPlatformAdmin,
}: WorkspaceSwitcherProps) {
  const [isPending, startTransition] = useTransition();

  const handleSelect = (orgId: string) => {
    if (orgId === currentOrgId) return;
    startTransition(async () => {
      const formData = new FormData();
      formData.set("organization_id", orgId);
      await switchWorkspace(formData);
    });
  };

  return (
    <div className="relative inline-block text-left group">
      <div className="flex items-center gap-2 rounded-lg border border-slate-200/80 bg-slate-50/80 px-2.5 py-1.5 text-xs transition hover:bg-slate-100 cursor-pointer">
        <Building2 className="h-3.5 w-3.5 text-blue-600 shrink-0" />
        <div className="flex flex-col text-left">
          <span className="font-semibold text-slate-800 max-w-[120px] sm:max-w-[150px] truncate leading-tight">
            {currentOrgName}
          </span>
          <span className="text-[10px] capitalize text-slate-400 leading-tight">
            {role}
          </span>
        </div>
        <ChevronDown className="h-3 w-3 text-slate-400 shrink-0" />
      </div>

      {/* Dropdown Menu */}
      <div className="absolute right-0 top-full mt-1.5 hidden w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg group-hover:block z-50 animate-in fade-in zoom-in-95 duration-100">
        <div className="px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Your Workspaces ({organizations.length})
        </div>
        <div className="max-h-56 overflow-y-auto space-y-0.5">
          {organizations.map((org) => {
            const isSelected = org.organization_id === currentOrgId;
            return (
              <button
                key={org.organization_id}
                disabled={isPending}
                onClick={() => handleSelect(org.organization_id)}
                className={`w-full flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs text-left transition ${
                  isSelected
                    ? "bg-blue-50 font-semibold text-blue-700"
                    : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                <div className="truncate">
                  <p className="truncate">{org.organization_name}</p>
                  <span className="text-[10px] capitalize text-slate-400 font-normal">
                    {org.role}
                  </span>
                </div>
                {isSelected && <Check className="h-3.5 w-3.5 text-blue-600 shrink-0 ml-1" />}
              </button>
            );
          })}
        </div>

        <div className="my-1 border-t border-slate-100" />

        <Link
          href="/onboarding?new=true"
          className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50 transition"
        >
          <Plus className="h-3.5 w-3.5" />
          + Create New Company
        </Link>

        {isPlatformAdmin && (
          <Link
            href="/admin"
            className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-purple-700 hover:bg-purple-50 transition"
          >
            <Shield className="h-3.5 w-3.5" />
            Platform Admin Panel
          </Link>
        )}
      </div>
    </div>
  );
}
