export type BusinessType =
  | "general"
  | "software"
  | "travels"
  | "medical"
  | "interiors"
  | "ecommerce_clothing"
  | "ecommerce_electronics";

export const BUSINESS_TYPES: Array<{ value: BusinessType; label: string }> = [
  { value: "software", label: "Software & IT Company" },
  { value: "travels", label: "Travels, Tours & Taxi Fleet" },
  { value: "medical", label: "Medical & Hospitality" },
  { value: "interiors", label: "Interiors & Architecture" },
  { value: "ecommerce_clothing", label: "E-Commerce (Clothing & Apparel)" },
  { value: "ecommerce_electronics", label: "E-Commerce (Electronics & Gadgets)" },
  { value: "general", label: "General Business / Services" },
];

export type WorkspaceOrg = {
  organization_id: string;
  role: string;
  organization_name: string;
  business_type?: BusinessType | string | null;
  legal_name?: string | null;
  email?: string | null;
  phone?: string | null;
  website?: string | null;
  address?: string | null;
  tax_id?: string | null;
  currency?: string | null;
  currency_symbol?: string | null;
  bank_name?: string | null;
  bank_account_no?: string | null;
  bank_ifsc?: string | null;
  bank_upi?: string | null;
  invoice_prefix?: string | null;
  quote_prefix?: string | null;
  invoice_terms?: string | null;
  quote_terms?: string | null;
  logo_url?: string | null;
  authorized_signatory?: string | null;
};

export type OrganizationProfile = {
  id: string;
  name: string;
  business_type: BusinessType | string;
  legal_name: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  address: string | null;
  tax_id: string | null;
  currency: string;
  currency_symbol: string;
  bank_name: string | null;
  bank_account_no: string | null;
  bank_ifsc: string | null;
  bank_upi: string | null;
  invoice_prefix: string;
  quote_prefix: string;
  invoice_terms: string | null;
  quote_terms: string | null;
  logo_url: string | null;
  authorized_signatory: string | null;
};

export type Product = {
  id: string;
  organization_id: string;
  name: string;
  sku: string | null;
  description: string | null;
  category: string;
  unit: string;
  unit_price: number;
  tax_rate: number;
  stock_qty: number;
  reorder_level: number;
  brand: string | null;
  variant_info: string | null;
  barcode: string | null;
  is_active: boolean;
  created_at: string;
};

export type InventoryMovement = {
  id: string;
  organization_id: string;
  product_id: string;
  product_name?: string;
  sku?: string | null;
  movement_type: "stock_in" | "stock_out" | "adjustment";
  quantity: number;
  reference: string | null;
  notes: string | null;
  created_at: string;
};

export type Booking = {
  id: string;
  organization_id: string;
  booking_number: string;
  booking_type:
    | "taxi"
    | "tour_package"
    | "medical_appointment"
    | "interior_site_visit"
    | "software_demo"
    | "other";
  customer_name: string;
  customer_phone: string | null;
  customer_email: string | null;
  pickup_or_location: string | null;
  dropoff_or_destination: string | null;
  scheduled_at: string;
  assigned_resource: string | null;
  guests_or_passengers: number;
  amount: number;
  status: "pending" | "confirmed" | "in_progress" | "completed" | "cancelled";
  notes: string | null;
  created_at: string;
};

export type OrderProject = {
  id: string;
  organization_id: string;
  order_number: string;
  order_type:
    | "ecommerce_order"
    | "software_project"
    | "interior_project"
    | "medical_care"
    | "travel_package"
    | "service_order";
  customer_name: string;
  customer_phone: string | null;
  customer_email: string | null;
  shipping_or_site_address: string | null;
  title_or_summary: string;
  status: "pending" | "processing" | "in_progress" | "shipped" | "completed" | "cancelled";
  total_amount: number;
  due_or_delivery_date: string | null;
  tracking_or_milestone: string | null;
  notes: string | null;
  created_at: string;
};

export type Quotation = {
  id: string;
  organization_id: string;
  quote_number: string;
  customer_name: string;
  customer_email: string | null;
  customer_phone: string | null;
  customer_company: string | null;
  customer_address: string | null;
  customer_tax_id: string | null;
  lead_id: string | null;
  contact_id: string | null;
  company_id: string | null;
  issue_date: string;
  valid_until: string;
  status: "draft" | "sent" | "accepted" | "declined" | "converted";
  currency: string;
  subtotal: number;
  tax_total: number;
  discount_total: number;
  total_amount: number;
  notes: string | null;
  terms: string | null;
  created_at: string;
  updated_at: string;
  item_count?: number;
};

export type QuotationItem = {
  id: string;
  quotation_id: string;
  product_id: string | null;
  description: string;
  quantity: number;
  unit_price: number;
  tax_rate: number;
  discount_rate: number;
  amount: number;
};

export type Invoice = {
  id: string;
  organization_id: string;
  invoice_number: string;
  quotation_id: string | null;
  customer_name: string;
  customer_email: string | null;
  customer_phone: string | null;
  customer_company: string | null;
  customer_address: string | null;
  customer_tax_id: string | null;
  lead_id: string | null;
  contact_id: string | null;
  company_id: string | null;
  issue_date: string;
  due_date: string;
  status: "draft" | "unpaid" | "partial" | "paid" | "overdue" | "cancelled";
  currency: string;
  subtotal: number;
  tax_total: number;
  discount_total: number;
  total_amount: number;
  paid_amount: number;
  balance_amount: number;
  notes: string | null;
  terms: string | null;
  bank_details: string | null;
  created_at: string;
  updated_at: string;
  item_count?: number;
};

export type InvoiceItem = {
  id: string;
  invoice_id: string;
  product_id: string | null;
  description: string;
  quantity: number;
  unit_price: number;
  tax_rate: number;
  discount_rate: number;
  amount: number;
};

export type InvoicePayment = {
  id: string;
  organization_id: string;
  invoice_id: string;
  amount: number;
  payment_method: "upi" | "bank_transfer" | "cash" | "credit_card" | "cheque" | "other";
  payment_date: string;
  reference_number: string | null;
  notes: string | null;
  created_at: string;
};

export type SalesFollowup = {
  id: string;
  organization_id: string;
  title: string;
  entity_type: "lead" | "quotation" | "invoice" | "general";
  entity_id: string | null;
  contact_name: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  due_date: string;
  status: "pending" | "completed" | "cancelled";
  priority: "low" | "normal" | "high" | "urgent";
  notes: string | null;
  created_at: string;
};
