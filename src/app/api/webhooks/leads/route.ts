import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    message: "Leadora Lead Capture Webhook Endpoint (Privyr-Compatible)",
    instructions:
      "Send a POST request with JSON or FormData containing 'name', 'phone' or 'email', and 'organization_id'.",
    samplePayload: {
      organization_id: "YOUR_WORKSPACE_UUID",
      name: "Rahul Mehta",
      phone: "+91 9876543210",
      email: "rahul@example.com",
      source: "Facebook Lead Ads",
      service: "Enterprise ERP",
      value: 50000,
      notes: "Inquired via Facebook ad campaign",
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    let payload: Record<string, unknown> = {};

    const contentType = req.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      payload = await req.json();
    } else if (contentType.includes("multipart/form-data") || contentType.includes("application/x-www-form-urlencoded")) {
      const form = await req.formData();
      form.forEach((value, key) => {
        payload[key] = value.toString();
      });
    } else {
      payload = await req.json();
    }

    const orgId =
      (payload.organization_id as string) ||
      req.nextUrl.searchParams.get("org_id");

    const name = (payload.name as string)?.trim() || (payload.full_name as string)?.trim();
    const phone = (payload.phone as string)?.trim() || (payload.mobile as string)?.trim() || null;
    const email = (payload.email as string)?.trim()?.toLowerCase() || null;
    const source = (payload.source as string)?.trim() || "Website Webhook";
    const service = (payload.service as string)?.trim() || (payload.product as string)?.trim() || null;
    const notes = (payload.notes as string)?.trim() || (payload.message as string)?.trim() || null;
    const rawValue = Number(payload.value || payload.amount || 0);
    const value = Number.isFinite(rawValue) && rawValue >= 0 ? rawValue : 0;

    if (!name) {
      return NextResponse.json({ error: "Lead name is required." }, { status: 400 });
    }

    let targetOrgId = orgId;
    if (!targetOrgId) {
      // Pick first organization if none provided
      const { rows } = await query<{ id: string }>("select id from public.organizations order by created_at limit 1");
      if (rows.length) targetOrgId = rows[0].id;
    }

    if (!targetOrgId) {
      return NextResponse.json({ error: "No organization found to assign this lead to." }, { status: 400 });
    }

    const { rows: inserted } = await query<{ id: string }>(
      `insert into public.leads (organization_id, name, email, phone, source, service, status, score, value, notes)
       values ($1, $2, $3, $4, $5, $6, 'new', 20, $7, $8)
       returning id`,
      [targetOrgId, name, email, phone, source, service, value, notes],
    );

    const leadId = inserted[0]?.id;

    // Record audit event
    if (leadId) {
      await query(
        `insert into public.audit_logs (organization_id, action, table_name, record_id, changes)
         values ($1, 'insert', 'leads', $2, $3)`,
        [targetOrgId, leadId, JSON.stringify({ source: "webhook", leadId, name, phone, email })],
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Lead received and saved to pipeline successfully.",
        lead_id: leadId,
      },
      { status: 201 },
    );
  } catch (error) {
    return NextResponse.json(
      {
        error: "Failed to process lead webhook.",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    );
  }
}

