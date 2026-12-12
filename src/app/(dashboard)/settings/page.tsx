import {
  Building2,
  Database,
  Receipt,
  FileText,
  CreditCard,
  MessageSquare,
  Shield,
  CheckCircle2,
  AlertTriangle,
  Globe,
  Mail,
  Phone,
  MapPin,
  Save,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getWorkspaceContext } from "@/lib/crm/server";
import { updateBusinessProfile } from "@/lib/crm/business-actions";
import { BUSINESS_TYPES } from "@/lib/crm/types";
import { CompanyLogoField } from "@/components/crm/CompanyLogoField";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { membership, organization } = await getWorkspaceContext();
  const rawDbUrl = process.env.DATABASE_URL || "";
  const dbConnected = Boolean(rawDbUrl && !rawDbUrl.includes("YOUR_PASSWORD"));
  let dbHost = "localhost";
  try {
    if (rawDbUrl) dbHost = new URL(rawDbUrl).hostname;
  } catch {
    dbHost = "configured";
  }

  return (
    <div className="flex flex-col gap-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Company & ERP Settings</h1>
        <p className="text-sm text-slate-500">
          Configure your business profile, GST/Tax details, bank credentials for invoices, and Fininvo billing defaults.
        </p>
      </div>

      {/* Main Business Profile Form */}
      <form action={updateBusinessProfile} className="space-y-6">
        {/* Company Identity */}
        <Card className="border-slate-200 shadow-xs">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-blue-600" />
              <CardTitle className="text-base text-slate-800">Company Identity & Profile</CardTitle>
            </div>
            <CardDescription>
              Your company name, address, and tax information appear automatically on quotations and invoices.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <CompanyLogoField initialLogoUrl={organization.logo_url} />

            <div className="space-y-1.5 sm:col-span-1">
              <Label htmlFor="name" className="text-xs font-semibold text-slate-700">Display Company Name *</Label>
              <Input
                id="name"
                name="name"
                defaultValue={organization.name}
                required
                placeholder="e.g. Acme Tech Solutions Pvt Ltd"
                className="text-sm"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-1">
              <Label htmlFor="legal_name" className="text-xs font-semibold text-slate-700">Legal / Registered Business Name</Label>
              <Input
                id="legal_name"
                name="legal_name"
                defaultValue={organization.legal_name || organization.name}
                placeholder="Official entity name registered with tax authorities"
                className="text-sm"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="business_type" className="text-xs font-semibold text-slate-700">Business Type / Industry Vertical</Label>
              <select
                id="business_type"
                name="business_type"
                defaultValue={organization.business_type || "general"}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-1 focus:ring-blue-600"
              >
                {BUSINESS_TYPES.map((bt) => (
                  <option key={bt.value} value={bt.value}>
                    {bt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5 sm:col-span-1">
              <Label htmlFor="tax_id" className="text-xs font-semibold text-slate-700">GSTIN / Tax ID / VAT Number</Label>
              <Input
                id="tax_id"
                name="tax_id"
                defaultValue={organization.tax_id || ""}
                placeholder="e.g. 27AABCL1234F1Z5 or VAT-998811"
                className="text-sm font-mono"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-1">
              <Label htmlFor="website" className="text-xs font-semibold text-slate-700">Company Website</Label>
              <Input
                id="website"
                name="website"
                type="url"
                defaultValue={organization.website || ""}
                placeholder="https://yourcompany.com"
                className="text-sm"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-1">
              <Label htmlFor="email" className="text-xs font-semibold text-slate-700">Billing / Support Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                defaultValue={organization.email || ""}
                placeholder="billing@yourcompany.com"
                className="text-sm"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-1">
              <Label htmlFor="phone" className="text-xs font-semibold text-slate-700">Business Phone Number</Label>
              <Input
                id="phone"
                name="phone"
                defaultValue={organization.phone || ""}
                placeholder="+91 98201 00000"
                className="text-sm"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="address" className="text-xs font-semibold text-slate-700">Full Business Address</Label>
              <Textarea
                id="address"
                name="address"
                rows={2}
                defaultValue={organization.address || ""}
                placeholder="Building, Street, Landmark, City, State, PIN/ZIP, Country"
                className="text-sm resize-none"
              />
            </div>
          </CardContent>
        </Card>

        {/* Bank & Payment Information for Invoices */}
        <Card className="border-slate-200 shadow-xs">
          <CardHeader>
            <div className="flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-emerald-600" />
              <CardTitle className="text-base text-slate-800">Bank & Receiving Payment Information</CardTitle>
            </div>
            <CardDescription>
              These banking credentials are printed directly at the footer of all client invoices and shared via WhatsApp payment links.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-1">
              <Label htmlFor="bank_name" className="text-xs font-semibold text-slate-700">Bank Name</Label>
              <Input
                id="bank_name"
                name="bank_name"
                defaultValue={organization.bank_name || ""}
                placeholder="e.g. HDFC Bank, ICICI Bank, Chase"
                className="text-sm"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-1">
              <Label htmlFor="bank_account_no" className="text-xs font-semibold text-slate-700">Bank Account Number</Label>
              <Input
                id="bank_account_no"
                name="bank_account_no"
                defaultValue={organization.bank_account_no || ""}
                placeholder="e.g. 50200088991122"
                className="text-sm font-mono"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-1">
              <Label htmlFor="bank_ifsc" className="text-xs font-semibold text-slate-700">IFSC / Routing / SWIFT Code</Label>
              <Input
                id="bank_ifsc"
                name="bank_ifsc"
                defaultValue={organization.bank_ifsc || ""}
                placeholder="e.g. HDFC0000240 or SWIFT code"
                className="text-sm font-mono uppercase"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-1">
              <Label htmlFor="bank_upi" className="text-xs font-semibold text-slate-700">UPI ID / Payment QR Handle</Label>
              <Input
                id="bank_upi"
                name="bank_upi"
                defaultValue={organization.bank_upi || ""}
                placeholder="e.g. yourcompany@hdfcbank"
                className="text-sm"
              />
            </div>
          </CardContent>
        </Card>

        {/* Invoice & Quotation Prefixes & Terms */}
        <Card className="border-slate-200 shadow-xs">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Receipt className="h-5 w-5 text-indigo-600" />
              <CardTitle className="text-base text-slate-800">Invoicing & Quotation Defaults</CardTitle>
            </div>
            <CardDescription>
              Fininvo-style automatic numbering, currency format, and default payment terms.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-1">
              <Label htmlFor="currency" className="text-xs font-semibold text-slate-700">Operating Currency</Label>
              <select
                id="currency"
                name="currency"
                defaultValue={organization.currency}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-1 focus:ring-blue-600"
              >
                <option value="INR">INR (₹ - Indian Rupee)</option>
                <option value="USD">USD ($ - US Dollar)</option>
                <option value="EUR">EUR (€ - Euro)</option>
                <option value="GBP">GBP (£ - British Pound)</option>
                <option value="AED">AED (د.إ - UAE Dirham)</option>
                <option value="SGD">SGD (S$ - Singapore Dollar)</option>
              </select>
            </div>

            <div className="space-y-1.5 sm:col-span-1">
              <Label htmlFor="currency_symbol" className="text-xs font-semibold text-slate-700">Currency Symbol</Label>
              <Input
                id="currency_symbol"
                name="currency_symbol"
                defaultValue={organization.currency_symbol}
                className="text-sm"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-1">
              <Label htmlFor="invoice_prefix" className="text-xs font-semibold text-slate-700">Invoice Number Prefix</Label>
              <Input
                id="invoice_prefix"
                name="invoice_prefix"
                defaultValue={organization.invoice_prefix}
                placeholder="INV-"
                className="text-sm font-mono"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-1">
              <Label htmlFor="quote_prefix" className="text-xs font-semibold text-slate-700">Quotation Number Prefix</Label>
              <Input
                id="quote_prefix"
                name="quote_prefix"
                defaultValue={organization.quote_prefix}
                placeholder="QT-"
                className="text-sm font-mono"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="authorized_signatory" className="text-xs font-semibold text-slate-700">Authorized Signatory Name / Title (Printed on Invoices & Quotes)</Label>
              <Input
                id="authorized_signatory"
                name="authorized_signatory"
                defaultValue={organization.authorized_signatory || "Authorized Signatory"}
                placeholder="e.g. Rajesh Sharma - Managing Director"
                className="text-sm"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="invoice_terms" className="text-xs font-semibold text-slate-700">Default Invoice Payment Terms</Label>
              <Textarea
                id="invoice_terms"
                name="invoice_terms"
                rows={2}
                defaultValue={organization.invoice_terms || "Payment is due within 15 days of invoice date. Late payments may attract 1.5% interest per month."}
                className="text-sm resize-none"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="quote_terms" className="text-xs font-semibold text-slate-700">Default Quotation Validity Terms</Label>
              <Textarea
                id="quote_terms"
                name="quote_terms"
                rows={2}
                defaultValue={organization.quote_terms || "This quotation is valid for 30 days. Prices are inclusive of applicable taxes unless specified."}
                className="text-sm resize-none"
              />
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-semibold flex items-center gap-2 px-6">
            <Save className="h-4 w-4" />
            Save Business Profile
          </Button>
        </div>
      </form>

      {/* Database Diagnostic Card */}
      <Card className="border-blue-100 shadow-xs bg-linear-to-r from-blue-50/40 to-white">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Database className="h-5 w-5 text-blue-600" />
              <CardTitle className="text-base text-slate-800">PostgreSQL Database Connection</CardTitle>
            </div>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                dbConnected ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-800"
              }`}
            >
              {dbConnected ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
              {dbConnected ? "Connected (Live)" : "Requires Configuration"}
            </span>
          </div>
          <CardDescription>
            Connected to PostgreSQL (<span className="font-mono">{dbHost}</span>) with persistent connection pooling.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-slate-600 space-y-2">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="rounded-lg bg-white border border-slate-200 p-2.5">
              <span className="text-slate-400 block">Database Host</span>
              <span className="font-semibold text-slate-800 font-mono truncate block">{dbHost}</span>
            </div>
            <div className="rounded-lg bg-white border border-slate-200 p-2.5">
              <span className="text-slate-400 block">Engine</span>
              <span className="font-semibold text-slate-800">PostgreSQL</span>
            </div>
            <div className="rounded-lg bg-white border border-slate-200 p-2.5">
              <span className="text-slate-400 block">Connection Pool</span>
              <span className="font-semibold text-slate-800">{dbConnected ? "Active" : "Not Configured"}</span>
            </div>
            <div className="rounded-lg bg-white border border-slate-200 p-2.5">
              <span className="text-slate-400 block">Workspace Role</span>
              <span className="font-semibold text-slate-800 capitalize">{membership.role}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
