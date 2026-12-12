"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ShieldCheck, UserCheck, Calculator, Lock, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

type LoginPortal = "admin" | "employee" | "accounts";

const PORTAL_TABS: Array<{ id: LoginPortal; label: string; subtitle: string; redirectPath: string }> = [
  { id: "admin", label: "Company Admin", subtitle: "Full Workspace, ERP & Admin Control", redirectPath: "/" },
  { id: "employee", label: "Employee", subtitle: "Leads, Bookings, Tasks & Operations", redirectPath: "/leads" },
  { id: "accounts", label: "Accounts", subtitle: "Quotations, Invoices & Billing", redirectPath: "/invoices" },
];

function formatAuthError(message?: string, statusText?: string) {
  const raw = message || statusText || "Failed to sign in. Please verify your credentials.";
  if (/ENOTFOUND|ECONNREFUSED|ETIMEDOUT|tenant\/user|getaddrinfo/i.test(raw)) {
    return `Database connection error (${raw}). Please verify DATABASE_URL in .env.local or deployment environment variables.`;
  }
  return raw;
}

export function LoginForm({ initialError, message }: { initialError?: string; message?: string }) {
  const [portal, setPortal] = useState<LoginPortal>("admin");
  const [error, setError] = useState(initialError || "");
  const [pending, startTransition] = useTransition();

  const activePortal = PORTAL_TABS.find((p) => p.id === portal) || PORTAL_TABS[0];

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    setError("");
    startTransition(async () => {
      try {
        const { error: signInError } = await authClient.signIn.email({
          email: String(formData.get("email") || "").trim().toLowerCase(),
          password: String(formData.get("password") || ""),
        });
        if (signInError) {
          setError(formatAuthError(signInError.message, signInError.statusText));
          return;
        }
        window.location.assign(activePortal.redirectPath);
      } catch (err) {
        setError(formatAuthError(err instanceof Error ? err.message : undefined));
      }
    });
  }

  return (
    <div className="space-y-5 text-white">
      {/* Role Portal Selector */}
      <div className="space-y-2">
        <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-white/15 bg-black/20 p-1 backdrop-blur-md">
          {PORTAL_TABS.map((tab) => {
            const isSelected = portal === tab.id;
            const Icon =
              tab.id === "admin" ? ShieldCheck : tab.id === "employee" ? UserCheck : Calculator;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPortal(tab.id)}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl py-2 px-1 text-[11px] font-semibold transition-all ${
                  isSelected
                    ? "bg-white text-slate-900 shadow-md"
                    : "text-blue-100/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
        <p className="text-center text-[11px] text-blue-100/75">{activePortal.subtitle}</p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-400/40 bg-red-500/20 p-3 text-center text-xs font-medium text-red-100 backdrop-blur-md">
          {error}
        </div>
      )}
      {message && (
        <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/20 p-3 text-center text-xs font-medium text-emerald-100 backdrop-blur-md">
          {message}
        </div>
      )}

      <form className="grid gap-4" onSubmit={handleSubmit}>
        <div className="grid gap-1.5">
          <Label htmlFor="email" className="text-xs font-medium text-blue-100">
            {portal === "admin" ? "Company Admin Email" : portal === "accounts" ? "Accounts Login Email" : "Employee Email"}
          </Label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-blue-200/70" />
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="name@company.com"
              required
              className="h-10 rounded-xl border-white/20 bg-white/10 pl-9 text-sm text-white placeholder:text-blue-200/50 focus-visible:border-white/50 focus-visible:ring-white/20"
            />
          </div>
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor="password" className="text-xs font-medium text-blue-100">Password</Label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-blue-200/70" />
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••••"
              required
              className="h-10 rounded-xl border-white/20 bg-white/10 pl-9 text-sm text-white placeholder:text-blue-200/50 focus-visible:border-white/50 focus-visible:ring-white/20"
            />
          </div>
        </div>

        <Button
          type="submit"
          disabled={pending}
          className="mt-2 h-10 w-full rounded-xl bg-linear-to-r from-blue-500 to-indigo-500 text-sm font-semibold text-white shadow-lg shadow-blue-900/30 hover:from-blue-400 hover:to-indigo-400 transition"
        >
          {pending ? "Signing in..." : `Sign in to ${activePortal.label}`}
        </Button>
      </form>

      <div className="border-t border-white/15 pt-4 text-center text-xs text-blue-100/80">
        <span>New business or team? </span>
        <Link href="/signup" className="font-semibold text-white underline-offset-4 hover:underline">
          Register your Company
        </Link>
      </div>
    </div>
  );
}
