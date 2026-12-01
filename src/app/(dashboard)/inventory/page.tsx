import Link from "next/link";
import { Boxes, AlertTriangle, ArrowDownLeft, ArrowUpRight, Package, Plus, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { query } from "@/lib/db";
import { getWorkspaceContext } from "@/lib/crm/server";
import { adjustInventoryStock } from "@/lib/crm/erp-v2-actions";
import type { Product, InventoryMovement } from "@/lib/crm/types";

export const dynamic = "force-dynamic";

export default async function InventoryPage() {
  const { organization } = await getWorkspaceContext();

  const [productsRes, movementsRes] = await Promise.all([
    query<Product>(
      `SELECT * FROM public.products WHERE organization_id = $1 ORDER BY stock_qty ASC, name ASC`,
      [organization.id],
    ),
    query<InventoryMovement>(
      `SELECT m.*, p.name as product_name, p.sku
       FROM public.inventory_movements m
       JOIN public.products p ON p.id = m.product_id
       WHERE m.organization_id = $1
       ORDER BY m.created_at DESC
       LIMIT 30`,
      [organization.id],
    ),
  ]);

  const products = productsRes.rows;
  const movements = movementsRes.rows;
  const sym = organization.currency_symbol || "₹";

  const totalUnits = products.reduce((sum, p) => sum + (Number(p.stock_qty) || 0), 0);
  const lowStockCount = products.filter((p) => Number(p.stock_qty) <= Number(p.reorder_level)).length;
  const stockValuation = products.reduce(
    (sum, p) => sum + (Number(p.stock_qty) || 0) * (Number(p.unit_price) || 0),
    0,
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Inventory & Stock Management</h1>
          <p className="text-sm text-slate-500">
            Track real-time stock levels, variants (Clothing sizes, Electronics models, Medical/Interior supplies), and warehouse movements.
          </p>
        </div>
        <Link href="/products">
          <Button className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5">
            <Plus className="h-4 w-4" />
            Add Catalog / Stock Item
          </Button>
        </Link>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total SKUs</span>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900">{products.length}</p>
          <span className="mt-1 text-xs text-slate-500">Active catalog items</span>
        </div>

        <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-blue-700">Total Units in Stock</span>
          <p className="mt-1 font-mono text-2xl font-bold text-blue-700">{totalUnits.toLocaleString()}</p>
          <span className="mt-1 text-xs text-blue-600">Available across warehouse</span>
        </div>

        <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">Inventory Valuation</span>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-700">
            {sym}{stockValuation.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
          <span className="mt-1 text-xs text-emerald-600">Retail value on hand</span>
        </div>

        <div className="rounded-xl border border-amber-100 bg-amber-50/50 p-4 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-amber-700">Low Stock Alerts</span>
          <p className="mt-1 font-mono text-2xl font-bold text-amber-700">{lowStockCount}</p>
          <span className="mt-1 text-xs text-amber-600">At or below reorder level</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Stock Table + Movement Ledger */}
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <h2 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
              <Boxes className="h-4 w-4 text-blue-600" />
              Live Stock Levels
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                    <th className="pb-2.5 pl-2">Item / Brand / Variant</th>
                    <th className="pb-2.5">SKU / Barcode</th>
                    <th className="pb-2.5 text-right">Price</th>
                    <th className="pb-2.5 text-right">Stock Qty</th>
                    <th className="pb-2.5 pr-2 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-slate-400">
                        <Package className="mx-auto h-8 w-8 mb-2 opacity-50" />
                        No inventory items yet. Add items in Products & Catalog first.
                      </td>
                    </tr>
                  ) : (
                    products.map((p) => {
                      const qty = Number(p.stock_qty) || 0;
                      const reorder = Number(p.reorder_level) || 5;
                      const isOut = qty <= 0;
                      const isLow = qty > 0 && qty <= reorder;

                      return (
                        <tr key={p.id} className="hover:bg-slate-50 transition">
                          <td className="py-2.5 pl-2">
                            <p className="font-semibold text-slate-900">{p.name}</p>
                            {(p.brand || p.variant_info) && (
                              <p className="text-[11px] text-slate-500">
                                {[p.brand, p.variant_info].filter(Boolean).join(" · ")}
                              </p>
                            )}
                          </td>
                          <td className="py-2.5 font-mono text-slate-600">
                            <p>{p.sku || "—"}</p>
                            {p.barcode && <p className="text-[10px] text-slate-400">{p.barcode}</p>}
                          </td>
                          <td className="py-2.5 text-right font-mono text-slate-700">
                            {sym}{Number(p.unit_price).toLocaleString()}
                          </td>
                          <td className="py-2.5 text-right font-mono font-bold text-slate-900">
                            {qty} <span className="text-[10px] font-normal text-slate-400">{p.unit}</span>
                          </td>
                          <td className="py-2.5 pr-2 text-right">
                            {isOut ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-700">
                                Out of Stock
                              </span>
                            ) : isLow ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                                <AlertTriangle className="h-3 w-3" /> Low Stock
                              </span>
                            ) : (
                              <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                In Stock
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Movement Ledger */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <h2 className="text-sm font-bold text-slate-800 mb-3">Recent Stock Movements</h2>
            {movements.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">No stock movements logged yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 font-semibold uppercase">
                      <th className="pb-2">Product</th>
                      <th className="pb-2">Type</th>
                      <th className="pb-2 text-right">Qty</th>
                      <th className="pb-2">Reference / Notes</th>
                      <th className="pb-2 text-right">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {movements.map((m) => (
                      <tr key={m.id}>
                        <td className="py-2 font-medium text-slate-800">{m.product_name}</td>
                        <td className="py-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                              m.movement_type === "stock_in"
                                ? "bg-emerald-100 text-emerald-800"
                                : m.movement_type === "stock_out"
                                ? "bg-rose-100 text-rose-800"
                                : "bg-blue-100 text-blue-800"
                            }`}
                          >
                            {m.movement_type === "stock_in" ? (
                              <ArrowDownLeft className="h-3 w-3" />
                            ) : m.movement_type === "stock_out" ? (
                              <ArrowUpRight className="h-3 w-3" />
                            ) : (
                              <RefreshCw className="h-3 w-3" />
                            )}
                            {m.movement_type.replace("_", " ")}
                          </span>
                        </td>
                        <td className="py-2 text-right font-mono font-bold">{Number(m.quantity)}</td>
                        <td className="py-2 text-slate-500">
                          {m.reference ? <span className="font-mono text-slate-700 mr-1">{m.reference}</span> : null}
                          {m.notes || ""}
                        </td>
                        <td className="py-2 text-right text-slate-400">
                          {new Date(m.created_at).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Stock Adjustment Form */}
        <div className="lg:col-span-1">
          <Card className="border-slate-200 shadow-xs sticky top-4">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold text-slate-800">Stock In / Stock Out</CardTitle>
              <CardDescription className="text-xs">
                Receive purchase stock, record sales dispatches, or audit inventory counts.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form action={adjustInventoryStock} className="space-y-3.5">
                <div className="space-y-1">
                  <Label htmlFor="product_id" className="text-xs font-semibold">Select Product *</Label>
                  <select
                    id="product_id"
                    name="product_id"
                    required
                    className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs shadow-xs focus:outline-none"
                  >
                    <option value="">-- Choose Item --</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (Stock: {Number(p.stock_qty)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label htmlFor="movement_type" className="text-xs font-semibold">Action *</Label>
                    <select
                      id="movement_type"
                      name="movement_type"
                      defaultValue="stock_in"
                      className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs shadow-xs focus:outline-none"
                    >
                      <option value="stock_in">Stock In (+ Add)</option>
                      <option value="stock_out">Stock Out (- Deduct)</option>
                      <option value="adjustment">Set Exact Qty</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="quantity" className="text-xs font-semibold">Quantity *</Label>
                    <Input
                      id="quantity"
                      name="quantity"
                      type="number"
                      step="any"
                      min="0.01"
                      required
                      placeholder="10"
                      className="text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="reference" className="text-xs font-semibold">PO / Order / Invoice Ref</Label>
                  <Input
                    id="reference"
                    name="reference"
                    placeholder="e.g. PO-2026-01 or ORD-004"
                    className="text-xs font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="notes" className="text-xs font-semibold">Remarks</Label>
                  <Input
                    id="notes"
                    name="notes"
                    placeholder="Supplier delivery or dispatch note"
                    className="text-xs"
                  />
                </div>

                <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs">
                  Update Stock Ledger
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
