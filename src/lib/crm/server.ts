import { cache } from "react";
import { redirect } from "next/navigation";
import { headers, cookies } from "next/headers";
import { auth } from "@/lib/auth";
import { query } from "@/lib/db";
import type { WorkspaceOrg, OrganizationProfile } from "./types";

export type { WorkspaceOrg, OrganizationProfile };

// Short-lived in-memory cache for workspace memberships to make sidebar navigation instant
const globalForCache = globalThis as typeof globalThis & {
  workspaceCache?: Map<string, { data: WorkspaceOrg[]; expiresAt: number }>;
};
const workspaceCache = globalForCache.workspaceCache ?? new Map<string, { data: WorkspaceOrg[]; expiresAt: number }>();
if (process.env.NODE_ENV !== "production") {
  globalForCache.workspaceCache = workspaceCache;
}

export function invalidateWorkspaceCache(userId?: string) {
  if (userId) {
    workspaceCache.delete(userId);
  } else {
    workspaceCache.clear();
  }
}

export function isPlatformAdmin(email: string | null | undefined) {
  if (!email) return false;
  const allowedEmails = (process.env.PLATFORM_ADMIN_EMAILS || "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  if (allowedEmails.length === 0) return true;
  return allowedEmails.includes(email.toLowerCase());
}

export const getAuthenticatedUser = cache(async () => {
  if (!process.env.DATABASE_URL || process.env.DATABASE_URL.includes("YOUR_PASSWORD")) {
    redirect("/login?error=Database+is+not+configured");
  }
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  return session.user;
});

export const getWorkspaceContext = cache(async () => {
  const user = await getAuthenticatedUser();

  let organizations: WorkspaceOrg[] | undefined;
  const cached = workspaceCache.get(user.id);
  if (cached && cached.expiresAt > Date.now()) {
    organizations = cached.data;
  } else {
    const res = await query<WorkspaceOrg>(
      `select 
         wm.organization_id, 
         wm.role, 
         o.name as organization_name,
         coalesce(o.business_type, 'general') as business_type,
         o.legal_name,
         o.email,
         o.phone,
         o.website,
         o.address,
         o.tax_id,
         coalesce(o.currency, 'INR') as currency,
         coalesce(o.currency_symbol, '₹') as currency_symbol,
         o.bank_name,
         o.bank_account_no,
         o.bank_ifsc,
         o.bank_upi,
         coalesce(o.invoice_prefix, 'INV-') as invoice_prefix,
         coalesce(o.quote_prefix, 'QT-') as quote_prefix,
         o.invoice_terms,
         o.quote_terms,
         o.logo_url,
         coalesce(o.authorized_signatory, 'Authorized Signatory') as authorized_signatory
       from public.workspace_members wm
       join public.organizations o on o.id = wm.organization_id
       where wm.user_id = $1
       order by wm.created_at`,
      [user.id],
    );
    organizations = res.rows;
    if (organizations.length > 0) {
      workspaceCache.set(user.id, { data: organizations, expiresAt: Date.now() + 30_000 });
    }
  }

  // If user has no workspace yet, send them to company registration (/onboarding)
  if (!organizations.length) redirect("/onboarding");

  const cookieStore = await cookies();
  const selectedOrgId = cookieStore.get("selected_org_id")?.value;

  const membership =
    organizations.find((org) => org.organization_id === selectedOrgId) ||
    organizations[0];

  const profile: OrganizationProfile = {
    id: membership.organization_id,
    name: membership.organization_name,
    business_type: membership.business_type || "general",
    legal_name: membership.legal_name || membership.organization_name,
    email: membership.email || null,
    phone: membership.phone || null,
    website: membership.website || null,
    address: membership.address || null,
    tax_id: membership.tax_id || null,
    currency: membership.currency || "INR",
    currency_symbol: membership.currency_symbol || "₹",
    bank_name: membership.bank_name || null,
    bank_account_no: membership.bank_account_no || null,
    bank_ifsc: membership.bank_ifsc || null,
    bank_upi: membership.bank_upi || null,
    invoice_prefix: membership.invoice_prefix || "INV-",
    quote_prefix: membership.quote_prefix || "QT-",
    invoice_terms: membership.invoice_terms || null,
    quote_terms: membership.quote_terms || null,
    logo_url: membership.logo_url || null,
    authorized_signatory: membership.authorized_signatory || "Authorized Signatory",
  };

  return {
    user,
    membership,
    organization: profile,
    userOrganizations: organizations,
  };
});
