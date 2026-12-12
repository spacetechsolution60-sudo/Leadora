"use client";

import { useState } from "react";
import { Plus, Trash2, Calculator, Receipt, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createInvoice } from "@/lib/crm/invoice-actions";
import type { Product, OrganizationProfile } from "@/lib/crm/types";

interface InvoiceFormProps {
  organization: OrganizationProfile;
  products: Product[];
  contacts: Array<{ id: string; first_name: string; last_name: string; email: string | null; phone: string | null; company_name: string | null }>;
}

interface LineItem {
  id: string;
  product_id?: string;
  description: string;
  quantity: number;
  unit_price: number;
  tax_rate: number;
  discount_rate: number;
}

export function InvoiceForm({ organization, products, contacts }: InvoiceFormProps) {
  const [{ issueDateDefault, dueDateDefault }] = useState(() => {
    const now = Date.now();
    return {
      issueDateDefault: new Date(now).toISOString().split("T")[0],
      dueDateDefault: new Date(now + 15 * 86400000).toISOString().split("T")[0],
    };
  });
  const [items, setItems] = useState<LineItem[]>([
    {
      id: "item-1",
      description: products[0]?.name || "Consulting & Professional Services",
      quantity: 1,
      unit_price: products[0]?.unit_price || 10000,
      tax_rate: products[0]?.tax_rate || 18,
      discount_rate: 0,
    },
  ]);

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerCompany, setCustomerCompany] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");

  const handleSelectContact = (contactId: string) => {
    const contact = contacts.find((c) => c.id === contactId);
    if (contact) {
      setCustomerName(`${contact.first_name} ${contact.last_name}`.trim());
      setCustomerEmail(contact.email || "");
      setCustomerPhone(contact.phone || "");
      setCustomerCompany(contact.company_name || "");
    }
  };

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      {
        id: `item-${Date.now()}`,
        description: "",
        quantity: 1,
        unit_price: 0,
        tax_rate: 18,
        discount_rate: 0,
      },
    ]);
  };

  const removeItem = (index: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const updateItem = <K extends keyof LineItem>(index: number, field: K, value: LineItem[K]) => {
    setItems((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const handleProductSelect = (index: number, productId: string) => {
    const prod = products.find((p) => p.id === productId);
    if (prod) {
      setItems((prev) => {
        const copy = [...prev];
        copy[index] = {
          ...copy[index],
          product_id: prod.id,
          description: prod.name + (prod.description ? ` - ${prod.description}` : ""),
          unit_price: Number(prod.unit_price),
          tax_rate: Number(prod.tax_rate),
        };
        return copy;
      });
    }
  };

  // Calculations
  const subtotal = items.reduce((acc, it) => acc + (Number(it.quantity) || 0) * (Number(it.unit_price) || 0), 0);
  const discountTotal = items.reduce((acc, it) => {
    const base = (Number(it.quantity) || 0) * (Number(it.unit_price) || 0);
    return acc + (base * (Number(it.discount_rate) || 0)) / 100;
  }, 0);
  const taxTotal = items.reduce((acc, it) => {
    const base = (Number(it.quantity) || 0) * (Number(it.unit_price) || 0);
    const discounted = base - (base * (Number(it.discount_rate) || 0)) / 100;
    return acc + (discounted * (Number(it.tax_rate) || 0)) / 100;
  }, 0);
  const totalAmount = subtotal - discountTotal + taxTotal;

  const sym = organization.currency_symbol || "₹";

  return (
    <form action={createInvoice} className="space-y-6">
      <input type="hidden" name="items_json" value={JSON.stringify(items)} />

      {/* Bill To & Customer Section */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-800">Bill To / Customer Details</h2>
            <p className="text-xs text-slate-500">Select an existing CRM contact or type new customer info.</p>
          </div>
          {contacts.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 font-medium">Quick Pick:</span>
              <select
                onChange={(e) => handleSelectContact(e.target.value)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 focus:outline-none"
              >
                <option value="">-- Choose Contact --</option>
                {contacts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.first_name} {c.last_name} {c.company_name ? `(${c.company_name})` : ""}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1">
            <Label htmlFor="customer_name" className="text-xs font-semibold">Customer / Client Name *</Label>
            <Input
              id="customer_name"
              name="customer_name"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="e.g. Vikram Malhotra"
              required
              className="text-sm"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="customer_company" className="text-xs font-semibold">Company / Organization</Label>
            <Input
              id="customer_company"
              name="customer_company"
              value={customerCompany}
              onChange={(e) => setCustomerCompany(e.target.value)}
              placeholder="e.g. Tata Consultancy Services"
              className="text-sm"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="customer_tax_id" className="text-xs font-semibold">Client GSTIN / Tax ID</Label>
            <Input
              id="customer_tax_id"
              name="customer_tax_id"
              placeholder="e.g. 27AAACT2727Q1ZW"
              className="text-sm font-mono"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="customer_email" className="text-xs font-semibold">Client Email</Label>
            <Input
              id="customer_email"
              name="customer_email"
              type="email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              placeholder="client@company.com"
              className="text-sm"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="customer_phone" className="text-xs font-semibold">Client Phone (for WhatsApp)</Label>
            <Input
              id="customer_phone"
              name="customer_phone"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="+91 98201 12345"
              className="text-sm"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="customer_address" className="text-xs font-semibold">Billing Address</Label>
            <Input
              id="customer_address"
              name="customer_address"
              value={customerAddress}
              onChange={(e) => setCustomerAddress(e.target.value)}
              placeholder="City, State, Country"
              className="text-sm"
            />
          </div>
        </div>

        {/* Invoice Dates */}
        <div className="mt-4 grid gap-4 sm:grid-cols-2 border-t border-slate-100 pt-3">
          <div className="space-y-1">
            <Label htmlFor="issue_date" className="text-xs font-semibold">Invoice Issue Date</Label>
            <Input
              id="issue_date"
              name="issue_date"
              type="date"
              defaultValue={issueDateDefault}
              className="text-sm"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="due_date" className="text-xs font-semibold">Payment Due Date</Label>
            <Input
              id="due_date"
              name="due_date"
              type="date"
              defaultValue={dueDateDefault}
              className="text-sm"
            />
          </div>
        </div>
      </div>

      {/* Itemized Products & Services Table */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-800">Itemized Bill / Line Items</h2>
            <p className="text-xs text-slate-500">Select catalog items or write custom invoice descriptions.</p>
          </div>
          <Button
            type="button"
            onClick={addItem}
            variant="outline"
            size="sm"
            className="flex items-center gap-1.5 text-xs text-blue-600 border-blue-200 hover:bg-blue-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Row
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                <th className="pb-2 w-1/3">Item / Service Description</th>
                <th className="pb-2 w-20">Qty</th>
                <th className="pb-2 w-28">Unit Price ({sym})</th>
                <th className="pb-2 w-20">Tax %</th>
                <th className="pb-2 w-20">Disc %</th>
                <th className="pb-2 w-28 text-right">Amount ({sym})</th>
                <th className="pb-2 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item, idx) => {
                const lineBase = (Number(item.quantity) || 0) * (Number(item.unit_price) || 0);
                const lineDisc = (lineBase * (Number(item.discount_rate) || 0)) / 100;
                const lineTax = ((lineBase - lineDisc) * (Number(item.tax_rate) || 0)) / 100;
                const lineTotal = lineBase - lineDisc + lineTax;

                return (
                  <tr key={item.id} className="align-top py-2">
                    <td className="py-2.5 pr-2">
                      {products.length > 0 && (
                        <select
                          value={item.product_id || ""}
                          onChange={(e) => handleProductSelect(idx, e.target.value)}
                          className="mb-1 w-full rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] text-slate-600"
                        >
                          <option value="">-- Catalog Item Shortcut --</option>
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} ({sym}{Number(p.unit_price).toLocaleString()} + {p.tax_rate}% tax)
                            </option>
                          ))}
                        </select>
                      )}
                      <Input
                        value={item.description}
                        onChange={(e) => updateItem(idx, "description", e.target.value)}
                        placeholder="Description of product or service provided"
                        required
                        className="text-xs"
                      />
                    </td>
                    <td className="py-2.5 pr-2">
                      <Input
                        type="number"
                        min="0.1"
                        step="any"
                        value={item.quantity}
                        onChange={(e) => updateItem(idx, "quantity", parseFloat(e.target.value) || 0)}
                        className="text-xs text-center"
                      />
                    </td>
                    <td className="py-2.5 pr-2">
                      <Input
                        type="number"
                        min="0"
                        step="any"
                        value={item.unit_price}
                        onChange={(e) => updateItem(idx, "unit_price", parseFloat(e.target.value) || 0)}
                        className="text-xs"
                      />
                    </td>
                    <td className="py-2.5 pr-2">
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        value={item.tax_rate}
                        onChange={(e) => updateItem(idx, "tax_rate", parseFloat(e.target.value) || 0)}
                        className="text-xs text-center"
                      />
                    </td>
                    <td className="py-2.5 pr-2">
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        value={item.discount_rate}
                        onChange={(e) => updateItem(idx, "discount_rate", parseFloat(e.target.value) || 0)}
                        className="text-xs text-center"
                      />
                    </td>
                    <td className="py-2.5 pr-2 text-right font-mono font-semibold text-slate-800 pt-3">
                      {sym}{lineTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-2.5 text-right pt-2.5">
                      <button
                        type="button"
                        onClick={() => removeItem(idx)}
                        disabled={items.length <= 1}
                        className="text-slate-400 hover:text-red-500 disabled:opacity-30"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Calculations Summary Card */}
        <div className="mt-4 flex flex-col sm:flex-row justify-between items-start gap-4 border-t border-slate-100 pt-4">
          <div className="w-full sm:max-w-md space-y-3">
            <div>
              <Label htmlFor="notes" className="text-xs font-semibold text-slate-700">Invoice Notes (Client Visible)</Label>
              <Textarea
                id="notes"
                name="notes"
                rows={2}
                placeholder="e.g. Thank you for your business. Please mention invoice number in wire transfer description."
                className="text-xs resize-none"
              />
            </div>
            <div>
              <Label htmlFor="terms" className="text-xs font-semibold text-slate-700">Payment Terms</Label>
              <Textarea
                id="terms"
                name="terms"
                rows={2}
                defaultValue={organization.invoice_terms || "Payment is due within 15 days of invoice date."}
                className="text-xs resize-none"
              />
            </div>
          </div>

          <div className="w-full sm:w-80 rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal:</span>
              <span className="font-mono font-medium">{sym}{subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </div>
            {discountTotal > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount Total:</span>
                <span className="font-mono font-medium">-{sym}{discountTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>Tax (GST/VAT):</span>
              <span className="font-mono font-medium">{sym}{taxTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="border-t border-slate-200 pt-2 flex justify-between items-center text-sm font-bold text-slate-900">
              <span>Grand Total Due:</span>
              <span className="text-base text-blue-700 font-mono">
                {sym}{totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => window.history.back()}>
          Cancel
        </Button>
        <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-semibold flex items-center gap-2 px-6">
          <Receipt className="h-4 w-4" />
          Generate & Save Invoice
        </Button>
      </div>
    </form>
  );
}

