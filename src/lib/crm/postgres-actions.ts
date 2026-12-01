"use server";

import { createHash, randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { pool, query } from "@/lib/db";
import { getAuthenticatedUser, getWorkspaceContext } from "@/lib/crm/server";

const LEAD_STATUSES = ["new", "contacted", "qualified", "proposal", "negotiation", "won", "lost"] as const;
const MEMBER_ROLES = ["admin", "manager", "sales", "marketing", "viewer"] as const;
type Context = Awaited<ReturnType<typeof getWorkspaceContext>>;

async function requireEditor() {
  const context = await getWorkspaceContext();
  if (context.membership.role === "viewer") throw new Error("Your workspace role does not allow changes.");
  return context;
}

function getText(formData: FormData, key: string, label: string, maxLength = 200) {
  const value = formData.get(key);
  if (typeof value !== "string") throw new Error(`${label} is required.`);
  const trimmed = value.trim();
  if (!trimmed) throw new Error(`${label} is required.`);
  if (trimmed.length > maxLength) throw new Error(`${label} must be ${maxLength} characters or fewer.`);
  return trimmed;
}

function getOptionalText(formData: FormData, key: string, maxLength = 500) {
  const value = formData.get(key);
  if (value === null || value === "") return null;
  if (typeof value !== "string") throw new Error("Invalid form value.");
  const trimmed = value.trim();
  if (trimmed.length > maxLength) throw new Error(`A field exceeds ${maxLength} characters.`);
  return trimmed || null;
}

function getOptionalId(formData: FormData, key: string) {
  const value = getOptionalText(formData, key, 64);
  if (value && !/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(value)) throw new Error("Invalid record selection.");
  return value;
}

function revalidateCRM(...paths: string[]) {
  for (const path of new Set(["/", "/leads", "/pipeline", "/contacts", "/companies", "/tasks", "/team", "/analytics", ...paths])) {
    revalidatePath(path);
  }
}

async function recordAudit(context: Context, action: string, table: string, recordId: string) {
  await query(
    "insert into public.audit_logs (organization_id, actor_id, action, table_name, record_id) values ($1, $2, $3, $4, $5)",
    [context.membership.organization_id, context.user.id, action, table, recordId],
  );
}

// ================= LEAD ACTIONS =================

export async function createLead(formData: FormData) {
  const context = await requireEditor();
  const name = getText(formData, "name", "Lead name");
  const score = Number(formData.get("score") ?? 0);
  const value = Number(formData.get("value") ?? 0);
  if (!Number.isInteger(score) || score < 0 || score > 100) throw new Error("Lead score must be between 0 and 100.");
  if (!Number.isFinite(value) || value < 0) throw new Error("Deal value must be zero or more.");
  const { rows } = await query<{ id: string }>(
    `insert into public.leads (organization_id, name, email, phone, source, service, company_id, status, score, value, owner_id)
     values ($1, $2, $3, $4, $5, $6, $7, 'new', $8, $9, $10) returning id`,
    [context.membership.organization_id, name, getOptionalText(formData, "email", 320), getOptionalText(formData, "phone", 40), getOptionalText(formData, "source", 100), getOptionalText(formData, "service", 160), getOptionalId(formData, "company_id"), score, value, context.user.id],
  );
  await recordAudit(context, "insert", "leads", rows[0].id);
  revalidateCRM();
}

export async function updateLeadStatus(formData: FormData) {
  const context = await requireEditor();
  const leadId = getText(formData, "lead_id", "Lead");
  const status = getText(formData, "status", "Status", 20);
  if (!LEAD_STATUSES.includes(status as (typeof LEAD_STATUSES)[number])) throw new Error("Choose a valid lead status.");
  const result = await query("update public.leads set status = $1, updated_at = now() where organization_id = $2 and id = $3", [status, context.membership.organization_id, leadId]);
  if (!result.rowCount) throw new Error("Lead not found in this workspace.");
  await recordAudit(context, "update", "leads", leadId);
  revalidateCRM(`/leads/${leadId}`);
}

export async function updateLead(formData: FormData) {
  const context = await requireEditor();
  const leadId = getText(formData, "lead_id", "Lead");
  const name = getText(formData, "name", "Lead name");
  const status = getText(formData, "status", "Status", 20);
  const value = Number(formData.get("value") ?? 0);
  if (!LEAD_STATUSES.includes(status as (typeof LEAD_STATUSES)[number])) throw new Error("Choose a valid lead status.");
  if (!Number.isFinite(value) || value < 0) throw new Error("Deal value must be zero or more.");
  const result = await query(
    `update public.leads set name = $1, email = $2, phone = $3, source = $4, service = $5,
     company_id = $6, notes = $7, value = $8, status = $9, updated_at = now()
     where organization_id = $10 and id = $11`,
    [name, getOptionalText(formData, "email", 320), getOptionalText(formData, "phone", 40), getOptionalText(formData, "source", 100), getOptionalText(formData, "service", 160), getOptionalId(formData, "company_id"), getOptionalText(formData, "notes", 5000), value, status, context.membership.organization_id, leadId],
  );
  if (!result.rowCount) throw new Error("Lead not found in this workspace.");
  await recordAudit(context, "update", "leads", leadId);
  revalidateCRM(`/leads/${leadId}`);
}

export async function deleteLead(formData: FormData) {
  const context = await requireEditor();
  const leadId = getText(formData, "lead_id", "Lead");
  const result = await query("delete from public.leads where organization_id = $1 and id = $2", [context.membership.organization_id, leadId]);
  if (!result.rowCount) throw new Error("Lead not found or already deleted.");
  await recordAudit(context, "delete", "leads", leadId);
  revalidateCRM();
  redirect("/leads");
}

// ================= COMPANY ACTIONS =================

export async function createCompany(formData: FormData) {
  const context = await requireEditor();
  const { rows } = await query<{ id: string }>(
    `insert into public.companies (organization_id, name, website, industry, phone, email, address, owner_id)
     values ($1, $2, $3, $4, $5, $6, $7, $8) returning id`,
    [context.membership.organization_id, getText(formData, "name", "Company name"), getOptionalText(formData, "website", 255), getOptionalText(formData, "industry", 120), getOptionalText(formData, "phone", 40), getOptionalText(formData, "email", 320), getOptionalText(formData, "address", 500), context.user.id],
  );
  await recordAudit(context, "insert", "companies", rows[0].id);
  revalidateCRM();
}

export async function updateCompany(formData: FormData) {
  const context = await requireEditor();
  const companyId = getText(formData, "company_id", "Company");
  const name = getText(formData, "name", "Company name");
  const result = await query(
    `update public.companies set name = $1, website = $2, industry = $3, phone = $4, email = $5, address = $6, updated_at = now()
     where organization_id = $7 and id = $8`,
    [name, getOptionalText(formData, "website", 255), getOptionalText(formData, "industry", 120), getOptionalText(formData, "phone", 40), getOptionalText(formData, "email", 320), getOptionalText(formData, "address", 500), context.membership.organization_id, companyId],
  );
  if (!result.rowCount) throw new Error("Company not found in this workspace.");
  await recordAudit(context, "update", "companies", companyId);
  revalidateCRM(`/companies/${companyId}`);
}

export async function deleteCompany(formData: FormData) {
  const context = await requireEditor();
  const companyId = getText(formData, "company_id", "Company");
  const result = await query("delete from public.companies where organization_id = $1 and id = $2", [context.membership.organization_id, companyId]);
  if (!result.rowCount) throw new Error("Company not found or already deleted.");
  await recordAudit(context, "delete", "companies", companyId);
  revalidateCRM();
  redirect("/companies");
}

// ================= CONTACT ACTIONS =================

export async function createContact(formData: FormData) {
  const context = await requireEditor();
  const { rows } = await query<{ id: string }>(
    `insert into public.contacts (organization_id, first_name, last_name, email, phone, title, company_id, owner_id)
     values ($1, $2, $3, $4, $5, $6, $7, $8) returning id`,
    [context.membership.organization_id, getText(formData, "first_name", "First name", 100), getOptionalText(formData, "last_name", 100) ?? "", getOptionalText(formData, "email", 320), getOptionalText(formData, "phone", 40), getOptionalText(formData, "title", 120), getOptionalId(formData, "company_id"), context.user.id],
  );
  await recordAudit(context, "insert", "contacts", rows[0].id);
  revalidateCRM();
}

export async function updateContact(formData: FormData) {
  const context = await requireEditor();
  const contactId = getText(formData, "contact_id", "Contact");
  const firstName = getText(formData, "first_name", "First name", 100);
  const result = await query(
    `update public.contacts set first_name = $1, last_name = $2, email = $3, phone = $4, title = $5, company_id = $6, updated_at = now()
     where organization_id = $7 and id = $8`,
    [firstName, getOptionalText(formData, "last_name", 100) ?? "", getOptionalText(formData, "email", 320), getOptionalText(formData, "phone", 40), getOptionalText(formData, "title", 120), getOptionalId(formData, "company_id"), context.membership.organization_id, contactId],
  );
  if (!result.rowCount) throw new Error("Contact not found in this workspace.");
  await recordAudit(context, "update", "contacts", contactId);
  revalidateCRM(`/contacts/${contactId}`);
}

export async function deleteContact(formData: FormData) {
  const context = await requireEditor();
  const contactId = getText(formData, "contact_id", "Contact");
  const result = await query("delete from public.contacts where organization_id = $1 and id = $2", [context.membership.organization_id, contactId]);
  if (!result.rowCount) throw new Error("Contact not found or already deleted.");
  await recordAudit(context, "delete", "contacts", contactId);
  revalidateCRM();
  redirect("/contacts");
}

// ================= TASK ACTIONS =================

export async function createTask(formData: FormData) {
  const context = await requireEditor();
  const dueDate = getOptionalText(formData, "due_at", 30);
  let dueAt: string | null = null;
  if (dueDate) {
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(dueDate)) throw new Error("Enter a valid due date.");
    const parsedDate = new Date(`${dueDate}+05:30`);
    if (Number.isNaN(parsedDate.getTime())) throw new Error("Enter a valid due date.");
    dueAt = parsedDate.toISOString();
  }
  const priority = getText(formData, "priority", "Priority", 20);
  if (!["low", "normal", "high", "urgent"].includes(priority)) throw new Error("Choose a valid task priority.");
  const { rows } = await query<{ id: string }>(
    `insert into public.tasks (organization_id, title, description, priority, due_at, assignee_id, lead_id, created_by)
     values ($1, $2, $3, $4, $5, $6, $7, $8) returning id`,
    [context.membership.organization_id, getText(formData, "title", "Task title"), getOptionalText(formData, "description", 2000), priority, dueAt, context.user.id, getOptionalId(formData, "lead_id"), context.user.id],
  );
  await recordAudit(context, "insert", "tasks", rows[0].id);
  revalidateCRM();
}

export async function updateTaskStatus(formData: FormData) {
  const context = await requireEditor();
  const taskId = getText(formData, "task_id", "Task");
  const status = getText(formData, "status", "Status", 20);
  if (!["open", "in_progress", "completed", "cancelled"].includes(status)) throw new Error("Choose a valid task status.");
  const result = await query("update public.tasks set status = $1, updated_at = now() where organization_id = $2 and id = $3", [status, context.membership.organization_id, taskId]);
  if (!result.rowCount) throw new Error("Task not found in this workspace.");
  await recordAudit(context, "update", "tasks", taskId);
  revalidateCRM();
}

export async function deleteTask(formData: FormData) {
  const context = await requireEditor();
  const taskId = getText(formData, "task_id", "Task");
  const result = await query("delete from public.tasks where organization_id = $1 and id = $2", [context.membership.organization_id, taskId]);
  if (!result.rowCount) throw new Error("Task not found or already deleted.");
  await recordAudit(context, "delete", "tasks", taskId);
  revalidateCRM();
}

// ================= ACTIVITIES & WHATSAPP LOGGING =================

export async function addLeadActivity(formData: FormData) {
  const context = await requireEditor();
  const leadId = getText(formData, "lead_id", "Lead");
  const body = getText(formData, "body", "Activity note", 5000);
  const type = getOptionalText(formData, "activity_type", 30) || "note";
  const { rows } = await query<{ id: string }>(
    `insert into public.activities (organization_id, lead_id, activity_type, body, created_by)
     select $1, l.id, $3, $4, $5 from public.leads l where l.organization_id = $1 and l.id = $2 returning id`,
    [context.membership.organization_id, leadId, type, body, context.user.id],
  );
  if (!rows.length) throw new Error("Lead not found in this workspace.");
  await recordAudit(context, "insert", "activities", rows[0].id);
  revalidateCRM(`/leads/${leadId}`);
}

export async function addContactActivity(formData: FormData) {
  const context = await requireEditor();
  const contactId = getText(formData, "contact_id", "Contact");
  const body = getText(formData, "body", "Activity note", 5000);
  const type = getOptionalText(formData, "activity_type", 30) || "note";
  const { rows } = await query<{ id: string }>(
    `insert into public.activities (organization_id, contact_id, activity_type, body, created_by)
     select $1, c.id, $3, $4, $5 from public.contacts c where c.organization_id = $1 and c.id = $2 returning id`,
    [context.membership.organization_id, contactId, type, body, context.user.id],
  );
  if (!rows.length) throw new Error("Contact not found in this workspace.");
  await recordAudit(context, "insert", "activities", rows[0].id);
  revalidateCRM(`/contacts/${contactId}`);
}

export async function addCompanyActivity(formData: FormData) {
  const context = await requireEditor();
  const companyId = getText(formData, "company_id", "Company");
  const body = getText(formData, "body", "Activity note", 5000);
  const type = getOptionalText(formData, "activity_type", 30) || "note";
  const { rows } = await query<{ id: string }>(
    `insert into public.activities (organization_id, company_id, activity_type, body, created_by)
     select $1, c.id, $3, $4, $5 from public.companies c where c.organization_id = $1 and c.id = $2 returning id`,
    [context.membership.organization_id, companyId, type, body, context.user.id],
  );
  if (!rows.length) throw new Error("Company not found in this workspace.");
  await recordAudit(context, "insert", "activities", rows[0].id);
  revalidateCRM(`/companies/${companyId}`);
}

export async function logWhatsAppActivity(entityType: "lead" | "contact", entityId: string, messageBody: string) {
  const context = await requireEditor();
  if (entityType === "lead") {
    await query(
      `insert into public.activities (organization_id, lead_id, activity_type, body, created_by)
       values ($1, $2, 'note', $3, $4)`,
      [context.membership.organization_id, entityId, `💬 WhatsApp Message Sent:\n"${messageBody}"`, context.user.id],
    );
    revalidateCRM(`/leads/${entityId}`);
  } else {
    await query(
      `insert into public.activities (organization_id, contact_id, activity_type, body, created_by)
       values ($1, $2, 'note', $3, $4)`,
      [context.membership.organization_id, entityId, `💬 WhatsApp Message Sent:\n"${messageBody}"`, context.user.id],
    );
    revalidateCRM(`/contacts/${entityId}`);
  }
}

// ================= TEAM & INVITATIONS =================

export async function createWorkspaceInvitation(formData: FormData) {
  const context = await getWorkspaceContext();
  if (!["owner", "admin"].includes(context.membership.role)) throw new Error("Only workspace owners and admins can invite teammates.");
  const email = getText(formData, "email", "Email address", 320).toLowerCase();
  const role = getText(formData, "role", "Role", 20);
  if (!MEMBER_ROLES.includes(role as (typeof MEMBER_ROLES)[number])) throw new Error("Choose a valid role.");
  if (context.membership.role === "admin" && role === "admin") throw new Error("Only the workspace owner can invite another admin.");
  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  await query(
    `insert into public.workspace_invitations (organization_id, email, role, token_hash, invited_by)
     values ($1, $2, $3, $4, $5)`,
    [context.membership.organization_id, email, role, tokenHash, context.user.id],
  );
  revalidatePath("/team");
  redirect(`/team?invite=${encodeURIComponent(token)}&email=${encodeURIComponent(email)}`);
}

export async function acceptWorkspaceInvitation(token: string) {
  const user = await getAuthenticatedUser();
  if (typeof token !== "string" || token.length < 20 || token.length > 200) throw new Error("Invalid invitation token.");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const client = await pool.connect();
  try {
    await client.query("begin");
    const invitation = await client.query<{ id: string; organization_id: string; role: string }>(
      `select id, organization_id, role from public.workspace_invitations
       where token_hash = $1 and lower(email) = lower($2) and accepted_at is null and expires_at > now()
       for update`,
      [tokenHash, user.email],
    );
    if (!invitation.rows.length) throw new Error("This invitation is invalid, expired, or for a different email address.");
    const invite = invitation.rows[0];
    await client.query(
      "insert into public.workspace_members (organization_id, user_id, role) values ($1, $2, $3) on conflict (organization_id, user_id) do nothing",
      [invite.organization_id, user.id, invite.role],
    );
    await client.query("update public.workspace_invitations set accepted_at = now() where id = $1", [invite.id]);
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
  revalidateCRM();
}

export async function updateMemberRole(formData: FormData) {
  const context = await getWorkspaceContext();
  if (!["owner", "admin"].includes(context.membership.role)) throw new Error("Only workspace owners and admins can change team roles.");
  const memberId = getText(formData, "member_id", "Team member");
  const role = getText(formData, "role", "Role", 20);
  if (!MEMBER_ROLES.includes(role as (typeof MEMBER_ROLES)[number])) throw new Error("Choose a valid team role.");
  if (context.membership.role === "admin" && role === "admin") throw new Error("Only the workspace owner can assign admin access.");
  const { rows } = await query<{ user_id: string; role: string }>(
    "select user_id, role from public.workspace_members where organization_id = $1 and id = $2",
    [context.membership.organization_id, memberId],
  );
  if (!rows.length) throw new Error("Team member not found in this workspace.");
  if (rows[0].role === "owner" || rows[0].user_id === context.user.id) throw new Error("You cannot change the workspace owner or your own role.");
  await query("update public.workspace_members set role = $1 where organization_id = $2 and id = $3", [role, context.membership.organization_id, memberId]);
  revalidatePath("/team");
}
