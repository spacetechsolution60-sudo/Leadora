"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { pool } from "@/lib/db";
import { getAuthenticatedUser, invalidateWorkspaceCache } from "@/lib/crm/server";

export async function createWorkspace(formData: FormData) {
  const name = formData.get("workspace_name");
  const businessType = String(formData.get("business_type") || "general").trim();

  if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 120) {
    throw new Error("Workspace name must be between 2 and 120 characters.");
  }
  const user = await getAuthenticatedUser();

  const client = await pool.connect();
  let newOrgId = "";
  try {
    await client.query("begin");
    const organization = await client.query<{ id: string }>(
      `insert into public.organizations (name, legal_name, business_type)
       values ($1, $1, $2)
       returning id`,
      [name.trim(), businessType],
    );
    newOrgId = organization.rows[0].id;
    await client.query(
      "insert into public.workspace_members (organization_id, user_id, role) values ($1, $2, 'owner')",
      [newOrgId, user.id],
    );
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }

  // Set selected workspace cookie to the newly created organization
  const cookieStore = await cookies();
  cookieStore.set("selected_org_id", newOrgId, { path: "/", maxAge: 60 * 60 * 24 * 365 });

  invalidateWorkspaceCache(user.id);
  revalidatePath("/", "layout");
  redirect("/");
}

export async function registerCompanyFromSignup(data: {
  companyName: string;
  businessType: string;
  phone?: string;
  taxId?: string;
}) {
  const name = (data.companyName || "").trim();
  const businessType = (data.businessType || "general").trim();
  const phone = (data.phone || "").trim() || null;
  const taxId = (data.taxId || "").trim() || null;

  if (name.length < 2 || name.length > 120) {
    throw new Error("Company name must be between 2 and 120 characters.");
  }

  const user = await getAuthenticatedUser();
  const client = await pool.connect();
  let newOrgId = "";

  try {
    await client.query("begin");
    const organization = await client.query<{ id: string }>(
      `insert into public.organizations (name, legal_name, business_type, phone, tax_id, email)
       values ($1, $1, $2, $3, $4, $5)
       returning id`,
      [name, businessType, phone, taxId, user.email || null],
    );
    newOrgId = organization.rows[0].id;
    await client.query(
      "insert into public.workspace_members (organization_id, user_id, role) values ($1, $2, 'owner')",
      [newOrgId, user.id],
    );
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }

  const cookieStore = await cookies();
  cookieStore.set("selected_org_id", newOrgId, { path: "/", maxAge: 60 * 60 * 24 * 365 });

  invalidateWorkspaceCache(user.id);
  revalidatePath("/", "layout");
  return { ok: true, organizationId: newOrgId };
}

export async function switchWorkspace(formData: FormData) {
  const orgId = formData.get("organization_id");
  if (typeof orgId !== "string" || !orgId) return;

  const cookieStore = await cookies();
  cookieStore.set("selected_org_id", orgId, { path: "/", maxAge: 60 * 60 * 24 * 365 });
  invalidateWorkspaceCache();
  revalidatePath("/", "layout");
  redirect("/");
}
