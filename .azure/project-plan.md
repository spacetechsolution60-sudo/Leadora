# Project Plan

**Status**: Planning
**Created**: 2026-11-04
**Mode**: NEW

---

## 1. Project Overview

**Goal**: Build an enterprise-ready CRM for sales teams to manage leads, contacts, accounts, opportunities, tasks, and customer-facing activity in the existing Next.js workspace with Supabase as the persistent data layer. The project is designed so that every module is independently testable.

**App Type**: Full-stack SSR

**API Login**: Yes

**Mode**: NEW

**Deployment Plan**: No deployment plan found

---

## 2. Backend — CRM API & Data Layer

| Component | Technology |
|-----------|-----------|
| **Language** | TypeScript |
| **Runtime** | Node |
| **Package Manager** | npm |
| **Test Runner** | vitest |
| **Mocking Library** | vi.mock |
| **Test Command** | npm test |
| **Orchestration** | docker-compose |

---

## 3. Frontend — Web App

| Component | Technology |
|-----------|-----------|
| **Language** | TypeScript |
| **Framework** | Next.js 16 with React 19 |
| **Package Manager** | npm |
| **Test Runner** | vitest |
| **Mocking Library** | vi.mock |
| **Test Command** | npm test |

---

## 4. Services Required

| Azure Service | Role in App | Environment Variable | Default Value (Local) | Classification |
|---------------|------------|---------------------|----------------------|----------------|
| Supabase PostgreSQL | Primary CRM database for leads, contacts, accounts, and opportunities | DATABASE_URL | postgresql://postgres:postgres@db.project-ref.supabase.co:5432/postgres | Essential |
| Supabase Storage | Attachments, proposals, and sales collateral | NEXT_PUBLIC_SUPABASE_URL | https://project-ref.supabase.co | Essential |

---

## 5. Prerequisites

### Run

| Tool | Service(s) | Installed | Version |
|------|------------|-----------|---------|
| Node.js | frontend, backend | ✅ | v24.14.0 |
| npm | frontend, backend | ✅ | 11.9.0 |
| TypeScript | frontend, backend | ✅ | Version 5.9.3 |

### Debug

| Tool | Service(s) | Installed | Version |
|------|------------|-----------|---------|
| Docker | frontend, backend | ❓ | unknown |
| Docker Compose | frontend, backend | ❓ | unknown |

---

## 6. Design System & UI

**Component Library**: Fluent UI v9
**Style Direction**: Modern data-dense CRM with subtle elevation, friendly rounded surfaces, and clear sales KPIs that are easy to scan at a glance.
**Typography**: Inter, system-ui

### Color Palette

| Token | Hex | Usage |
|-------|-----|-------|
| `primary` | `#0F172A` | Primary navigation, active table rows, key actions |
| `accent`  | `#14B8A6` | Secondary highlights, pipeline progress, positive states |
| `surface` | `#F8FAFC` | Page and panel backgrounds |
| `text`    | `#0F172A` | Main body text |
| `muted`   | `#64748B` | Supporting text, metadata, placeholder values |
| `border`  | `#E2E8F0` | Dividers, cards, form controls |

### Pages

| Page | Route | Purpose | Layout |
|------|-------|---------|--------|
| Dashboard | `/` | Executive overview of pipeline health and sales trend | header + nav + grid + table |
| Leads | `/leads` | Active lead pipeline and conversion follow-up | sidebar + table + action-bar |
| Opportunities | `/opportunities` | Sales-stage board for open deals and forecast | tabs + card-list + action-bar |
| Accounts | `/accounts` | Account registry and account health details | sidebar + table + form |
| Settings | `/settings` | Team, workspace, role, and notification preferences | form + sidebar |

> **Layout tokens are layout INTENT, not implementation.** The scaffold agent renders them using `Component Library` primitives per the scaffold skill's `frontend-quality-bar.md`. Recognized tokens: `header, nav, sidebar, hero, main, list, card-list, grid, form, table, actions, action-bar, tabs, modal, footer`. Compound tokens: `split(a|b)` (1:2 columns), `two-column(a+b)` (1:1 columns).

### Sample Content

Dashboard — revenue:
| Account | Pipeline | MRR | Stage | Status |
| Northwind Labs | $84,000 | $12,400 | Proposal | Healthy |
| Eastlake Health | $63,500 | $8,900 | Negotiation | At risk |
| Harbor Retail | $112,000 | $15,300 | Discovery | Healthy |

Leads — lead:
| Lead | Company | Value | Owner | Status |
| Emily Carter | Brightlane | $24,000 | Sara Kim | Qualified |
| Daniel Ross | Cove & Co | $18,500 | Priya Shah | New |
| Lina Ortiz | Meridian Works | $31,200 | Omar Chen | Meeting scheduled |

Opportunities — opportunity:
| Deal | Account | Stage | Forecast | Priority |
| Growth Platform | Northwind Labs | Proposal | $84,000 | High |
| Telemetry Expansion | Harbor Retail | Discovery | $36,000 | Medium |
| Renewal Upsell | Eastlake Health | Negotiation | $52,500 | High |

Accounts — account:
| Name | Segment | Health | Renewal | Region |
| Northwind Labs | Enterprise | Strong | 2027-04-15 | US West |
| Harbor Retail | Mid-market | Stable | 2026-12-12 | North America |
| Eastlake Health | Healthcare | Watchlist | 2026-09-09 | US East |

Settings — workspace: default pipeline = Enterprise sales · email alerts = Weekly summary · timezone = America/Los_Angeles

---

## 7. Project Structure

```text
project-root/
├── .azure/
│   ├── project-plan.md
│   └── .preview-temp/
│       ├── theme.css
│       ├── manifest.json
│       ├── dashboard.html
│       ├── leads.html
│       ├── opportunities.html
│       ├── accounts.html
│       └── settings.html
├── .env.example
├── .gitignore
├── package.json
├── public/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── health/route.ts
│   │   │   ├── leads/route.ts
│   │   │   ├── accounts/route.ts
│   │   │   └── opportunities/route.ts
│   │   ├── (dashboard)/
│   │   │   ├── page.tsx
│   │   │   ├── loading.tsx
│   │   │   └── error.tsx
│   │   ├── leads/
│   │   │   └── page.tsx
│   │   ├── opportunities/
│   │   │   └── page.tsx
│   │   ├── accounts/
│   │   │   └── page.tsx
│   │   ├── settings/
│   │   │   └── page.tsx
│   │   ├── globals.css
│   │   └── layout.tsx
│   ├── components/
│   │   ├── shell/
│   │   ├── crm/
│   │   └── forms/
│   ├── lib/
│   │   ├── supabase.ts
│   │   ├── crm.ts
│   │   └── utils.ts
│   ├── modules/
│   │   ├── leads/
│   │   ├── opportunities/
│   │   ├── accounts/
│   │   └── activities/
│   └── types/
│       ├── crm.ts
│       └── api.ts
├── supabase/
│   ├── config.toml
│   └── migrations/
├── README.md
└── tsconfig.json
```

---

## 8. Route Definitions

| # | Method | Path | Description | Request Body | Response Body | Status Codes |
|---|--------|------|-------------|-------------|--------------|-------------|
| 1 | GET | `/api/health` | Health check for the web app and data layer | — | `{ status, services }` | 200, 503 |
| 2 | GET | `/api/leads` | Collect all leads with filters and owner assignment | — | `{ items, total, filters }` | 200, 400 |
| 3 | POST | `/api/leads` | Create a new lead record and validation summary | `{ name, company, email, value, ownerId }` | `{ lead, createdAt }` | 200, 201, 422 |
| 4 | GET | `/api/opportunities` | Return pipeline totals, deal stages, and forecast values | — | `{ items, totals }` | 200 |
| 5 | GET | `/api/accounts` | List customer organizations and account activity summaries | — | `{ items, total }` | 200 |
| 6 | GET | `/api/activities` | Get recent sales activity and follow-up records | — | `{ items }` | 200 |

---

## 9. Next Steps

1. Run **azure-project-scaffold** to execute this plan for the Next.js CRM and Supabase-backed data model.
2. Run **azure-project-integrate** to wire the frontend to live data, create SQL migrations, and smoke-test the backend.
3. Run **azure-debug-plan** → **azure-debug-generate** for local Docker orchestration and VS Code debugging support if the team wants emulator-based verification.
4. Run the **azure-deploy** agent when ready; it uses **azure-app-onboard** for architecture, cost estimation, IaC generation, provisioning, and health verification.