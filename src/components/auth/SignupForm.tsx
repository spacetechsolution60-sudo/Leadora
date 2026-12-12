"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Building2, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { acceptWorkspaceInvitation } from "@/lib/crm/postgres-actions";
import { registerCompanyFromSignup } from "@/lib/crm/workspace-actions";
import { BUSINESS_TYPES } from "@/lib/crm/types";
import { authClient } from "@/lib/auth-client";

export function SignupForm({ invitationToken, initialError }: { invitationToken?: string; initialError?: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"company" | "employee">(invitationToken ? "employee" : "company");
  const [error, setError] = useState(initialError || "");
  const [pending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    setError("");
    startTransition(async () => {
      const fullName = String(formData.get("full_name") || "").trim();
      const email = String(formData.get("email") || "").trim().toLowerCase();
      const password = String(formData.get("password") || "");

      const { error: signUpError } = await authClient.signUp.email({
        name: fullName,
        email,
        password,
      });

      if (signUpError) {
        setError(
          signUpError.message ||
            signUpError.statusText ||
            "Failed to create account. Check that DATABASE_URL (Session Pooler on Vercel) and BETTER_AUTH_SECRET are configured.",
        );
        return;
      }

      if (invitationToken) {
        try {
          await acceptWorkspaceInvitation(invitationToken);
          window.location.assign("/");
        } catch (invitationError) {
          setError(invitationError instanceof Error ? invitationError.message : "Could not accept this invitation.");
          router.refresh();
          return;
        }
      } else if (mode === "company") {
        try {
          await registerCompanyFromSignup({
            companyName: String(formData.get("company_name") || ""),
            businessType: String(formData.get("business_type") || "general"),
            phone: String(formData.get("company_phone") || ""),
            taxId: String(formData.get("tax_id") || ""),
          });
          window.location.assign("/");
        } catch (regErr) {
          setError(regErr instanceof Error ? regErr.message : "Account created, please complete company setup.");
          window.location.assign("/onboarding");
          return;
        }
      } else {
        window.location.assign("/onboarding");
      }
    });
  }

  return (
    <div className="space-y-5 text-white">
      {!invitationToken && (
        <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-white/15 bg-black/20 p-1 backdrop-blur-md">
          <button
            type="button"
            onClick={() => setMode("company")}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-all ${
              mode === "company"
                ? "bg-white text-slate-900 shadow-md"
                : "text-blue-100/80 hover:bg-white/10 hover:text-white"
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            Register New Company
          </button>
          <button
            type="button"
            onClick={() => setMode("employee")}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-all ${
              mode === "employee"
                ? "bg-white text-slate-900 shadow-md"
                : "text-blue-100/80 hover:bg-white/10 hover:text-white"
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" />
            Employee / Personal
          </button>
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-xl border border-red-400/40 bg-red-500/20 p-3 text-center text-xs font-medium text-red-100 backdrop-blur-md">
          {error}
        </div>
      )}

      <form className="grid gap-3.5" onSubmit={handleSubmit}>
        {mode === "company" && !invitationToken && (
          <div className="rounded-2xl border border-white/15 bg-white/8 p-3.5 space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-blue-200">
              Company Registration Details
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1">
                <Label htmlFor="company_name" className="text-xs text-blue-100">Company Name *</Label>
                <Input
                  id="company_name"
                  name="company_name"
                  required
                  minLength={2}
                  placeholder="e.g. Spacetec Solution"
                  className="h-9 rounded-xl border-white/20 bg-white/10 text-xs text-white placeholder:text-blue-200/50"
                />
              </div>
              <div className="grid gap-1">
                <Label htmlFor="business_type" className="text-xs text-blue-100">Business Industry *</Label>
                <select
                  id="business_type"
                  name="business_type"
                  defaultValue="software"
                  className="h-9 w-full rounded-xl border border-white/20 bg-slate-900/80 px-2.5 text-xs text-white focus:outline-none"
                >
                  {BUSINESS_TYPES.map((bt) => (
                    <option key={bt.value} value={bt.value} className="bg-slate-900 text-white">
                      {bt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1">
                <Label htmlFor="company_phone" className="text-xs text-blue-100">Company Phone</Label>
                <Input
                  id="company_phone"
                  name="company_phone"
                  placeholder="+91 98201 00000"
                  className="h-9 rounded-xl border-white/20 bg-white/10 text-xs text-white placeholder:text-blue-200/50"
                />
              </div>
              <div className="grid gap-1">
                <Label htmlFor="tax_id" className="text-xs text-blue-100">GSTIN / Tax ID (Optional)</Label>
                <Input
                  id="tax_id"
                  name="tax_id"
                  placeholder="27AABCS1234F1Z5"
                  className="h-9 rounded-xl border-white/20 bg-white/10 font-mono text-xs text-white placeholder:text-blue-200/50"
                />
              </div>
            </div>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-1">
            <Label htmlFor="full_name" className="text-xs text-blue-100">
              {mode === "company" ? "Admin Full Name *" : "Your Full Name *"}
            </Label>
            <Input
              id="full_name"
              name="full_name"
              autoComplete="name"
              placeholder="Your name"
              required
              maxLength={120}
              className="h-9 rounded-xl border-white/20 bg-white/10 text-xs text-white placeholder:text-blue-200/50"
            />
          </div>
          <div className="grid gap-1">
            <Label htmlFor="email" className="text-xs text-blue-100">Login Email *</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="admin@company.com"
              required
              className="h-9 rounded-xl border-white/20 bg-white/10 text-xs text-white placeholder:text-blue-200/50"
            />
          </div>
        </div>

        <div className="grid gap-1">
          <Label htmlFor="password" className="text-xs text-blue-100">Password *</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={10}
            placeholder="Minimum 10 characters"
            required
            className="h-9 rounded-xl border-white/20 bg-white/10 text-xs text-white placeholder:text-blue-200/50"
          />
        </div>

        <Button
          type="submit"
          disabled={pending}
          className="mt-2 h-10 w-full rounded-xl bg-linear-to-r from-blue-500 to-indigo-500 text-sm font-semibold text-white shadow-lg shadow-blue-900/30 hover:from-blue-400 hover:to-indigo-400 transition"
        >
          {pending
            ? "Creating workspace..."
            : mode === "company" && !invitationToken
            ? "Register Company & Create Admin Account"
            : "Create Account"}
        </Button>
      </form>

      <div className="border-t border-white/15 pt-4 text-center text-xs text-blue-100/80">
        <span>Already have an account? </span>
        <Link href="/login" className="font-semibold text-white underline-offset-4 hover:underline">
          Sign in
        </Link>
      </div>
    </div>
  );
}
