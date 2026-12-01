"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Boxes,
  Briefcase,
  Building2,
  Car,
  CheckSquare,
  CircleHelp,
  FileText,
  Home,
  Kanban,
  Package,
  PhoneCall,
  Receipt,
  Settings,
  Shield,
  Users,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/ui/logo";
import type { BusinessType } from "@/lib/crm/types";

type NavItem = {
  name: string;
  href: string;
  icon: LucideIcon;
};

type NavGroup = {
  section: string;
  items: NavItem[];
};

function getNavigationForBusiness(businessType?: BusinessType | string | null): NavGroup[] {
  const type = businessType || "general";

  const manageSection: NavGroup = {
    section: "Manage & Admin",
    items: [
      { name: "Revenue & Analytics", href: "/analytics", icon: BarChart3 },
      { name: "Company Settings", href: "/settings", icon: Settings },
      { name: "Team & Access", href: "/team", icon: UsersRound },
      { name: "Platform Admin", href: "/admin", icon: Shield },
    ],
  };

  if (type === "software") {
    return [
      {
        section: "Sales & Pipeline",
        items: [
          { name: "Overview", href: "/", icon: Home },
          { name: "Leads", href: "/leads", icon: Users },
          { name: "Pipeline", href: "/pipeline", icon: Kanban },
          { name: "Sales Follow-ups", href: "/followups", icon: PhoneCall },
          { name: "Contacts", href: "/contacts", icon: UsersRound },
          { name: "Corporate Accounts", href: "/companies", icon: Building2 },
        ],
      },
      {
        section: "Billing & Accounts",
        items: [
          { name: "Quotations / Estimates", href: "/quotations", icon: FileText },
          { name: "Invoices & Billing", href: "/invoices", icon: Receipt },
          { name: "Services & Plans", href: "/products", icon: Package },
        ],
      },
      {
        section: "Delivery & Tasks",
        items: [
          { name: "Software Projects", href: "/operations", icon: Briefcase },
          { name: "Tasks & Reminders", href: "/tasks", icon: CheckSquare },
        ],
      },
      manageSection,
    ];
  }

  if (type === "travels") {
    return [
      {
        section: "Sales & CRM",
        items: [
          { name: "Overview", href: "/", icon: Home },
          { name: "Leads", href: "/leads", icon: Users },
          { name: "Pipeline", href: "/pipeline", icon: Kanban },
          { name: "Sales Follow-ups", href: "/followups", icon: PhoneCall },
          { name: "Contacts", href: "/contacts", icon: UsersRound },
          { name: "Corporate Accounts", href: "/companies", icon: Building2 },
        ],
      },
      {
        section: "Fleet & Bookings",
        items: [
          { name: "Taxi & Bookings", href: "/bookings", icon: Car },
          { name: "Tour Packages", href: "/operations", icon: Briefcase },
          { name: "Packages & Rates", href: "/products", icon: Package },
        ],
      },
      {
        section: "Billing & Accounts",
        items: [
          { name: "Quotations / Estimates", href: "/quotations", icon: FileText },
          { name: "Invoices & Billing", href: "/invoices", icon: Receipt },
          { name: "Tasks & Reminders", href: "/tasks", icon: CheckSquare },
        ],
      },
      manageSection,
    ];
  }

  if (type === "ecommerce_clothing" || type === "ecommerce_electronics") {
    return [
      {
        section: "Sales & Customers",
        items: [
          { name: "Overview", href: "/", icon: Home },
          { name: "Leads", href: "/leads", icon: Users },
          { name: "Sales Follow-ups", href: "/followups", icon: PhoneCall },
          { name: "Customers", href: "/contacts", icon: UsersRound },
        ],
      },
      {
        section: "Store & Inventory",
        items: [
          { name: "Orders & Fulfillment", href: "/operations", icon: Briefcase },
          { name: "Inventory & Stock", href: "/inventory", icon: Boxes },
          { name: "Products & Catalog", href: "/products", icon: Package },
        ],
      },
      {
        section: "Billing & Accounts",
        items: [
          { name: "Quotations / Estimates", href: "/quotations", icon: FileText },
          { name: "Invoices & Billing", href: "/invoices", icon: Receipt },
          { name: "Tasks & Reminders", href: "/tasks", icon: CheckSquare },
        ],
      },
      manageSection,
    ];
  }

  if (type === "medical") {
    return [
      {
        section: "CRM & Patients",
        items: [
          { name: "Overview", href: "/", icon: Home },
          { name: "Inquiries & Leads", href: "/leads", icon: Users },
          { name: "Follow-ups", href: "/followups", icon: PhoneCall },
          { name: "Patients", href: "/contacts", icon: UsersRound },
          { name: "Corporate / Insurance", href: "/companies", icon: Building2 },
        ],
      },
      {
        section: "Clinic & Care",
        items: [
          { name: "Appointments", href: "/bookings", icon: Car },
          { name: "Patient Care & Wards", href: "/operations", icon: Briefcase },
          { name: "Pharmacy & Supplies", href: "/inventory", icon: Boxes },
          { name: "Services & Medicines", href: "/products", icon: Package },
        ],
      },
      {
        section: "Billing & Accounts",
        items: [
          { name: "Quotations / Estimates", href: "/quotations", icon: FileText },
          { name: "Invoices & Billing", href: "/invoices", icon: Receipt },
          { name: "Tasks & Reminders", href: "/tasks", icon: CheckSquare },
        ],
      },
      manageSection,
    ];
  }

  if (type === "interiors") {
    return [
      {
        section: "Sales & Pipeline",
        items: [
          { name: "Overview", href: "/", icon: Home },
          { name: "Leads", href: "/leads", icon: Users },
          { name: "Pipeline", href: "/pipeline", icon: Kanban },
          { name: "Sales Follow-ups", href: "/followups", icon: PhoneCall },
          { name: "Clients", href: "/contacts", icon: UsersRound },
          { name: "Corporate Accounts", href: "/companies", icon: Building2 },
        ],
      },
      {
        section: "Projects & Materials",
        items: [
          { name: "Interior Projects", href: "/operations", icon: Briefcase },
          { name: "Site Visits", href: "/bookings", icon: Car },
          { name: "Materials & Stock", href: "/inventory", icon: Boxes },
          { name: "Catalog & Materials", href: "/products", icon: Package },
        ],
      },
      {
        section: "Billing & Accounts",
        items: [
          { name: "Quotations / Estimates", href: "/quotations", icon: FileText },
          { name: "Invoices & Billing", href: "/invoices", icon: Receipt },
          { name: "Tasks & Reminders", href: "/tasks", icon: CheckSquare },
        ],
      },
      manageSection,
    ];
  }

  // Default: general (shows all modules)
  return [
    {
      section: "Sales & CRM",
      items: [
        { name: "Overview", href: "/", icon: Home },
        { name: "Leads", href: "/leads", icon: Users },
        { name: "Pipeline", href: "/pipeline", icon: Kanban },
        { name: "Sales Follow-ups", href: "/followups", icon: PhoneCall },
        { name: "Contacts", href: "/contacts", icon: UsersRound },
        { name: "Corporate Accounts", href: "/companies", icon: Building2 },
      ],
    },
    {
      section: "ERP & Billing",
      items: [
        { name: "Quotations / Estimates", href: "/quotations", icon: FileText },
        { name: "Invoices & Billing", href: "/invoices", icon: Receipt },
        { name: "Products & Catalog", href: "/products", icon: Package },
        { name: "Inventory & Stock", href: "/inventory", icon: Boxes },
      ],
    },
    {
      section: "Industry Operations",
      items: [
        { name: "Taxi & Bookings", href: "/bookings", icon: Car },
        { name: "Orders & Projects", href: "/operations", icon: Briefcase },
        { name: "Tasks & Reminders", href: "/tasks", icon: CheckSquare },
      ],
    },
    manageSection,
  ];
}

export function Sidebar({ businessType }: { businessType?: BusinessType | string | null }) {
  const pathname = usePathname();
  const navigation = getNavigationForBusiness(businessType);

  return (
    <aside className="relative z-20 flex h-full w-64 shrink-0 flex-col overflow-y-auto border-r border-white/60 bg-white/75 backdrop-blur-xl px-3 py-5 shadow-[4px_0_24px_rgba(15,23,42,0.03)] max-md:h-auto max-md:w-full max-md:overflow-visible max-md:border-r-0 max-md:border-b max-md:px-3 max-md:py-2 print:hidden">
      <div className="flex items-center gap-2 px-2 pb-2 max-md:hidden">
        <Logo className="h-8" />
      </div>
      <nav aria-label="Main navigation" className="mt-4 flex flex-col gap-4 max-md:mt-0 max-md:flex-row max-md:gap-4 max-md:overflow-x-auto max-md:py-1">
        {navigation.map((group) => (
          <div key={group.section} className="flex flex-col gap-1 max-md:shrink-0">
            <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 max-md:hidden">
              {group.section}
            </p>
            {group.items.map((item) => {
              const active = item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  prefetch={true}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group flex items-center gap-3 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors max-md:px-2.5 max-md:py-1.5 max-md:text-xs",
                    active
                      ? "bg-primary text-primary-foreground font-semibold shadow-sm"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <item.icon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      active ? "text-primary-foreground" : "text-muted-foreground group-hover:text-foreground",
                    )}
                  />
                  {item.name}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="mt-auto border-t border-border pt-4 max-md:hidden">
        <p className="flex items-center gap-2 px-3 text-xs leading-5 text-muted-foreground">
          <CircleHelp className="h-3.5 w-3.5" />
          Leadora Multi-Industry ERP
        </p>
      </div>
    </aside>
  );
}
