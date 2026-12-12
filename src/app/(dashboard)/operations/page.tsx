import {
  Briefcase,
  ShoppingBag,
  MessageCircle,
  Receipt,
  Plus,
  Calendar,
  Truck,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { query } from "@/lib/db";
import { getWorkspaceContext } from "@/lib/crm/server";
import {
  createOrderProject,
  updateOrderProjectStatus,
  convertOrderToInvoice,
} from "@/lib/crm/erp-v2-actions";
import type { OrderProject } from "@/lib/crm/types";

export const dynamic = "force-dynamic";

const ORDER_TYPES = [
  { value: "ecommerce_order", label: "E-Commerce Order (Clothing / Electronics)" },
  { value: "software_project", label: "Software / IT Project" },
  { value: "interior_project", label: "Interiors & Architecture Project" },
  { value: "medical_care", label: "Medical / Hospitality Care" },
  { value: "travel_package", label: "Travel / Holiday Package" },
  { value: "service_order", label: "General Service Order" },
];

export default async function OperationsPage(props: {
  searchParams: Promise<{ status?: string }>;
}) {
  const searchParams = await props.searchParams;
  const { organization } = await getWorkspaceContext();
  const filterStatus = searchParams?.status || "all";

  let sql = `SELECT * FROM public.orders_projects WHERE organization_id = $1`;
  const params: unknown[] = [organization.id];

  if (filterStatus !== "all") {
    params.push(filterStatus);
    sql += ` AND status = $${params.length}`;
  }

  sql += ` ORDER BY created_at DESC`;

  const [ordersRes, kpiRes] = await Promise.all([
    query<OrderProject>(sql, params),
    query<{
      total: string;
      active: string;
      completed: string;
      total_value: string;
    }>(
      `SELECT 
         count(*)::text as total,
         count(*) filter (where status in ('pending', 'processing', 'in_progress', 'shipped'))::text as active,
         count(*) filter (where status = 'completed')::text as completed,
         coalesce(sum(total_amount) filter (where status != 'cancelled'), 0)::text as total_value
       FROM public.orders_projects
       WHERE organization_id = $1`,
      [organization.id],
    ),
  ]);

  const orders = ordersRes.rows;
  const kpis = kpiRes.rows[0];
  const sym = organization.currency_symbol || "₹";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Orders, Projects & Fulfillment</h1>
        <p className="text-sm text-slate-500">
          Unified operations hub for E-Commerce orders (Clothing, Electronics), Software delivery sprints, Interior projects, and Medical hospitality.
        </p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Orders / Projects</span>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900">{kpis.total}</p>
          <span className="mt-1 text-xs text-slate-500">All recorded orders & jobs</span>
        </div>

        <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-blue-700">Active / In Fulfillment</span>
          <p className="mt-1 font-mono text-2xl font-bold text-blue-700">{kpis.active}</p>
          <span className="mt-1 text-xs text-blue-600">Processing, in progress or shipped</span>
        </div>

        <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">Delivered / Completed</span>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-700">{kpis.completed}</p>
          <span className="mt-1 text-xs text-emerald-600">Successfully closed</span>
        </div>

        <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-indigo-700">Order / Project Value</span>
          <p className="mt-1 font-mono text-2xl font-bold text-indigo-700">
            {sym}{parseFloat(kpis.total_value).toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
          <span className="mt-1 text-xs text-indigo-600">Gross operations volume</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Orders/Projects List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-100 pb-3 mb-4">
              {[
                { id: "all", label: "All" },
                { id: "pending", label: "Pending" },
                { id: "processing", label: "Processing" },
                { id: "in_progress", label: "In Progress" },
                { id: "shipped", label: "Shipped" },
                { id: "completed", label: "Completed" },
              ].map((t) => (
                <a
                  key={t.id}
                  href={`/operations?status=${t.id}`}
                  className={`rounded-lg px-3 py-1 text-xs font-medium transition ${
                    filterStatus === t.id
                      ? "bg-indigo-600 text-white font-semibold"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {t.label}
                </a>
              ))}
            </div>

            <div className="space-y-3">
              {orders.length === 0 ? (
                <div className="py-12 text-center text-slate-400">
                  <ShoppingBag className="mx-auto h-8 w-8 mb-2 opacity-50" />
                  No orders or projects yet. Create one using the panel on the right.
                </div>
              ) : (
                orders.map((o) => (
                  <div key={o.id} className="rounded-xl border border-slate-200 p-4 hover:border-slate-300 transition">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-indigo-600">{o.order_number}</span>
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-700">
                            {o.order_type.replace("_", " ")}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                              o.status === "completed"
                                ? "bg-emerald-100 text-emerald-800"
                                : o.status === "shipped" || o.status === "in_progress"
                                ? "bg-blue-100 text-blue-800"
                                : o.status === "cancelled"
                                ? "bg-red-100 text-red-700"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {o.status.replace("_", " ")}
                          </span>
                        </div>

                        <h3 className="text-sm font-bold text-slate-900">
                          {o.title_or_summary}
                          <span className="font-mono text-xs font-semibold text-indigo-700 ml-2">
                            {sym}{Number(o.total_amount).toLocaleString()}
                          </span>
                        </h3>

                        <p className="text-xs text-slate-600">
                          Client: <strong>{o.customer_name}</strong>
                          {o.shipping_or_site_address ? ` · ${o.shipping_or_site_address}` : ""}
                        </p>

                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500">
                          {o.due_or_delivery_date && (
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              Due / Delivery: {new Date(o.due_or_delivery_date).toLocaleDateString()}
                            </span>
                          )}
                          {o.tracking_or_milestone && (
                            <span className="flex items-center gap-1">
                              <Truck className="h-3 w-3" /> {o.tracking_or_milestone}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {o.customer_phone && (
                          <a
                            href={`https://wa.me/${o.customer_phone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
                              `Hello ${o.customer_name}, update on ${o.order_number} (${o.title_or_summary}) from ${organization.name}: Current status is ${o.status.toUpperCase()}. ${o.tracking_or_milestone ? "Details: " + o.tracking_or_milestone : ""}`,
                            )}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            WhatsApp
                          </a>
                        )}

                        {o.status === "pending" && (
                          <form action={updateOrderProjectStatus.bind(null, o.id, "in_progress")}>
                            <Button type="submit" variant="outline" size="sm" className="h-7 text-xs">
                              Start / Process
                            </Button>
                          </form>
                        )}

                        {(o.status === "processing" || o.status === "in_progress") && (
                          <form action={updateOrderProjectStatus.bind(null, o.id, "completed")}>
                            <Button type="submit" variant="outline" size="sm" className="h-7 text-xs text-emerald-700 border-emerald-200">
                              <CheckCircle2 className="h-3 w-3 mr-1" />
                              Complete
                            </Button>
                          </form>
                        )}

                        <form action={convertOrderToInvoice.bind(null, o.id)}>
                          <Button type="submit" size="sm" className="h-7 bg-blue-600 hover:bg-blue-700 text-white text-xs">
                            <Receipt className="h-3 w-3 mr-1" />
                            Invoice
                          </Button>
                        </form>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Create Order / Project Form */}
        <div className="lg:col-span-1">
          <Card className="border-slate-200 shadow-xs sticky top-4">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold text-slate-800">New Order / Project</CardTitle>
              <CardDescription className="text-xs">
                Log an e-commerce order, software sprint, interior contract, or care plan.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form action={createOrderProject} className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="order_type" className="text-xs font-semibold">Operation Type *</Label>
                  <select
                    id="order_type"
                    name="order_type"
                    defaultValue={
                      organization.business_type === "software"
                        ? "software_project"
                        : organization.business_type === "interiors"
                        ? "interior_project"
                        : organization.business_type === "medical"
                        ? "medical_care"
                        : "ecommerce_order"
                    }
                    className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs shadow-xs focus:outline-none"
                  >
                    {ORDER_TYPES.map((ot) => (
                      <option key={ot.value} value={ot.value}>{ot.label}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="title_or_summary" className="text-xs font-semibold">Order / Project Title *</Label>
                  <Input
                    id="title_or_summary"
                    name="title_or_summary"
                    required
                    placeholder="e.g. 2x Cotton Jacket (L) / Cloud Portal v2"
                    className="text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label htmlFor="customer_name" className="text-xs font-semibold">Customer Name *</Label>
                    <Input id="customer_name" name="customer_name" required placeholder="Client name" className="text-xs" />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="customer_phone" className="text-xs font-semibold">Phone / WhatsApp</Label>
                    <Input id="customer_phone" name="customer_phone" placeholder="+91 98..." className="text-xs" />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="shipping_or_site_address" className="text-xs font-semibold">Shipping / Site Address</Label>
                  <Input id="shipping_or_site_address" name="shipping_or_site_address" placeholder="Delivery address or project site" className="text-xs" />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label htmlFor="total_amount" className="text-xs font-semibold">Amount ({sym})</Label>
                    <Input id="total_amount" name="total_amount" type="number" step="any" min="0" defaultValue="0" className="text-xs font-mono" />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="due_or_delivery_date" className="text-xs font-semibold">Due / Delivery Date</Label>
                    <Input id="due_or_delivery_date" name="due_or_delivery_date" type="date" className="text-xs" />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="tracking_or_milestone" className="text-xs font-semibold">AWB Tracking / Milestone</Label>
                  <Input id="tracking_or_milestone" name="tracking_or_milestone" placeholder="AWB123456 or Phase 1 Design" className="text-xs" />
                </div>

                <Button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs">
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  Create Order / Project
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
