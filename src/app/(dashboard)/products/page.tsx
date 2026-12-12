import { Plus, Package, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { query } from "@/lib/db";
import { getWorkspaceContext } from "@/lib/crm/server";
import { createProduct } from "@/lib/crm/invoice-actions";
import type { Product } from "@/lib/crm/types";

export const dynamic = "force-dynamic";

export default async function ProductsPage(props: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const searchParams = await props.searchParams;
  const { organization } = await getWorkspaceContext();
  const q = searchParams?.q?.trim() || "";

  let sql = `SELECT * FROM public.products WHERE organization_id = $1`;
  const params: unknown[] = [organization.id];

  if (q) {
    params.push(`%${q}%`);
    sql += ` AND (name ILIKE $${params.length} OR sku ILIKE $${params.length} OR brand ILIKE $${params.length} OR description ILIKE $${params.length})`;
  }

  sql += ` ORDER BY created_at DESC`;

  const productsRes = await query<Product>(sql, params);
  const products = productsRes.rows;
  const sym = organization.currency_symbol || "₹";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Products & Services Catalog</h1>
          <p className="text-sm text-slate-500">
            Universal Price Book for Software Licenses, E-Commerce (Clothing/Electronics), Travel Packages, Medical & Interiors.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between gap-3 mb-4">
              <span className="text-xs font-semibold text-slate-500">
                {products.length} Items in Catalog
              </span>
              <form className="relative w-64">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                <Input
                  name="q"
                  defaultValue={q}
                  placeholder="Search product, SKU, brand..."
                  className="pl-8 text-xs bg-slate-50 border-slate-200"
                />
              </form>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                    <th className="pb-3 pl-2">Product / Service</th>
                    <th className="pb-3">SKU / Variant</th>
                    <th className="pb-3">Category</th>
                    <th className="pb-3 text-right">Stock</th>
                    <th className="pb-3 text-right">Tax</th>
                    <th className="pb-3 pr-2 text-right">Price</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400">
                        <Package className="mx-auto h-8 w-8 mb-2 opacity-50" />
                        No catalog items found. Use the form on the right to add products or services.
                      </td>
                    </tr>
                  ) : (
                    products.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/80 transition">
                        <td className="py-3 pl-2">
                          <p className="font-semibold text-slate-900">{p.name}</p>
                          {(p.brand || p.description) && (
                            <p className="text-[11px] text-slate-500 line-clamp-1">
                              {p.brand ? `[${p.brand}] ` : ""}{p.description || ""}
                            </p>
                          )}
                        </td>
                        <td className="py-3 font-mono text-slate-600">
                          <p>{p.sku || "—"}</p>
                          {p.variant_info && <p className="text-[10px] text-slate-400 font-sans">{p.variant_info}</p>}
                        </td>
                        <td className="py-3">
                          <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700">
                            {p.category}
                          </span>
                        </td>
                        <td className="py-3 text-right font-mono font-semibold text-slate-700">
                          {Number(p.stock_qty || 0)} <span className="text-[10px] font-normal text-slate-400">{p.unit}</span>
                        </td>
                        <td className="py-3 text-right font-mono text-slate-600">
                          {p.tax_rate}%
                        </td>
                        <td className="py-3 pr-2 text-right font-mono font-bold text-slate-900">
                          {sym}{Number(p.unit_price).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Add Product Form */}
        <div className="lg:col-span-1">
          <Card className="border-slate-200 shadow-xs sticky top-4">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Plus className="h-4 w-4 text-blue-600" />
                <CardTitle className="text-base font-bold text-slate-800">Add Catalog / Inventory Item</CardTitle>
              </div>
              <CardDescription className="text-xs">
                Supports software licenses, clothing sizes, electronics models, medical & interior items.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form action={createProduct} className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="name" className="text-xs font-semibold">Item Name *</Label>
                  <Input id="name" name="name" required placeholder="e.g. Cloud ERP / Cotton Shirt / LED TV" className="text-xs" />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label htmlFor="sku" className="text-xs font-semibold">SKU / Code</Label>
                    <Input id="sku" name="sku" placeholder="SKU-001" className="text-xs font-mono" />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="category" className="text-xs font-semibold">Category</Label>
                    <Input id="category" name="category" defaultValue="General" placeholder="Clothing, Software, Taxi..." className="text-xs" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label htmlFor="brand" className="text-xs font-semibold">Brand / Make</Label>
                    <Input id="brand" name="brand" placeholder="e.g. Nike, Sony, Dell" className="text-xs" />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="variant_info" className="text-xs font-semibold">Variant (Size / Model)</Label>
                    <Input id="variant_info" name="variant_info" placeholder="Size L / 256GB / 1Yr" className="text-xs" />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <Label htmlFor="unit" className="text-xs font-semibold">Unit</Label>
                    <Input id="unit" name="unit" defaultValue="unit" placeholder="pcs, hr, km" className="text-xs" />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="unit_price" className="text-xs font-semibold">Price ({sym}) *</Label>
                    <Input id="unit_price" name="unit_price" type="number" step="any" min="0" required placeholder="1500" className="text-xs font-mono" />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="tax_rate" className="text-xs font-semibold">Tax %</Label>
                    <Input id="tax_rate" name="tax_rate" type="number" step="any" min="0" max="100" defaultValue="18" className="text-xs font-mono" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label htmlFor="stock_qty" className="text-xs font-semibold">Opening Stock</Label>
                    <Input id="stock_qty" name="stock_qty" type="number" step="any" min="0" defaultValue="0" className="text-xs font-mono" />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="reorder_level" className="text-xs font-semibold">Low Stock Alert</Label>
                    <Input id="reorder_level" name="reorder_level" type="number" step="any" min="0" defaultValue="5" className="text-xs font-mono" />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="description" className="text-xs font-semibold">Description / Specs</Label>
                  <Textarea id="description" name="description" rows={2} placeholder="Specifications or service scope." className="text-xs resize-none" />
                </div>

                <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs mt-1">
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  Save to Price Book & Stock
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
