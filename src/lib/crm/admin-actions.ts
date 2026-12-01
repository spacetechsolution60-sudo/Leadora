"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { hashPassword } from "better-auth/crypto";
import { pool, query } from "@/lib/db";
import { getAuthenticatedUser, isPlatformAdmin, invalidateWorkspaceCache } from "./server";

export async function adminCreateCompanyWithLogin(formData: FormData) {
  const currentUser = await getAuthenticatedUser();
  if (!isPlatformAdmin(currentUser.email)) {
    throw new Error("Unauthorized: Platform admin access required.");
  }

  const companyName = String(formData.get("company_name") || "").trim();
  const businessType = String(formData.get("business_type") || "general").trim();
  const adminName = String(formData.get("admin_name") || "").trim();
  const adminEmail = String(formData.get("admin_email") || "").trim().toLowerCase();
  const adminPassword = String(formData.get("admin_password") || "");

  if (companyName.length < 2) throw new Error("Company name must be at least 2 characters.");
  if (!adminName) throw new Error("Admin full name is required.");
  if (!adminEmail || !adminEmail.includes("@")) throw new Error("Valid admin email is required.");
  if (adminPassword.length < 10) throw new Error("Password must be at least 10 characters.");

  const hashedPassword = await hashPassword(adminPassword);
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Create Organization
    const orgRes = await client.query<{ id: string }>(
      `INSERT INTO public.organizations (name, legal_name, business_type)
       VALUES ($1, $1, $2)
       RETURNING id`,
      [companyName, businessType],
    );
    const orgId = orgRes.rows[0].id;

    // 2. Check if user already exists, otherwise create user + credential account
    const existingUser = await client.query<{ id: string }>(
      `SELECT id FROM public."user" WHERE email = $1`,
      [adminEmail],
    );

    let userId: string;
    if (existingUser.rows.length > 0) {
      userId = existingUser.rows[0].id;
    } else {
      userId = `usr_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
      await client.query(
        `INSERT INTO public."user" (id, name, email, "emailVerified", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, true, now(), now())`,
        [userId, adminName, adminEmail],
      );

      await client.query(
        `INSERT INTO public.account (id, "accountId", "providerId", "userId", password, "createdAt", "updatedAt")
         VALUES ($1, $2, 'credential', $3, $4, now(), now())`,
        [`acc_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`, userId, userId, hashedPassword],
      );
    }

    // 3. Link user as owner of the new company
    await client.query(
      `INSERT INTO public.workspace_members (organization_id, user_id, role)
       VALUES ($1, $2, 'owner')
       ON CONFLICT (organization_id, user_id) DO NOTHING`,
      [orgId, userId],
    );

    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }

  invalidateWorkspaceCache();
  revalidatePath("/admin/workspaces");
  revalidatePath("/admin/users");
  revalidatePath("/admin");
}

export async function adminDeleteWorkspace(organizationId: string) {
  const currentUser = await getAuthenticatedUser();
  if (!isPlatformAdmin(currentUser.email)) {
    throw new Error("Unauthorized");
  }
  await query(`DELETE FROM public.organizations WHERE id = $1`, [organizationId]);
  invalidateWorkspaceCache();
  revalidatePath("/admin/workspaces");
  revalidatePath("/admin");
}
