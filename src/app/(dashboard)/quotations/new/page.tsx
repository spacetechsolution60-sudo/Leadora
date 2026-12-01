import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";
import { query } from "@/lib/db";
import { getWorkspaceContext } from "@/lib/crm/server";
import { QuotationForm } from "@/components/crm/QuotationForm";
import type { Product } from "@/lib/crm/types";

export const dynamic = "force-dynamic";

export default async function NewQuotationPage() {
  const { organization } = await getWorkspaceContext();

  const [productsRes, contactsRes] = await Promise.all([
    query<Product>(
      `SELECT * FROM public.products WHERE organization_id = $1 AND is_active = true ORDER BY name ASC`,
      [organization.id],
    ),
    query<{
      id: string;
      first_name: string;
      last_name: string;
      email: string | null;
      phone: string | null;
      company_name: string | null;
    }>(
      `SELECT c.id, c.first_name, c.last_name, c.email, c.phone, comp.name as company_name
       FROM public.contacts c
       LEFT JOIN public.companies comp ON comp.id = c.company_id
       WHERE c.organization_id = $1
       ORDER BY c.first_name ASC
       LIMIT 50`,
      [organization.id],
    ),
  ]);

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center gap-3">
        <Link
          href="/quotations"
          className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 transition"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <FileText className="h-6 w-6 text-indigo-600" />
            Create Quotation / Estimate
          </h1>
          <p className="text-xs text-slate-500">
            Fininvo proposal engine for {organization.name}.
          </p>
        </div>
      </div>

      <QuotationForm
        organization={organization}
        products={productsRes.rows}
        contacts={contactsRes.rows}
      />
    </div>
  );
}

