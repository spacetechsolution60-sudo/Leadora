import {
  Car,
  Calendar,
  MapPin,
  Phone,
  MessageCircle,
  CheckCircle2,
  Clock,
  Receipt,
  Plus,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { query } from "@/lib/db";
import { getWorkspaceContext } from "@/lib/crm/server";
import { createBooking, updateBookingStatus, convertBookingToInvoice } from "@/lib/crm/erp-v2-actions";
import type { Booking } from "@/lib/crm/types";

export const dynamic = "force-dynamic";

const BOOKING_TYPES = [
  { value: "taxi", label: "Taxi / Cab Booking" },
  { value: "tour_package", label: "Tour / Travel Package" },
  { value: "medical_appointment", label: "Medical / Clinic Appointment" },
  { value: "interior_site_visit", label: "Interior Site Visit / Measurement" },
  { value: "software_demo", label: "Software Demo / Consultation" },
  { value: "other", label: "Other Booking" },
];

export default async function BookingsPage(props: {
  searchParams: Promise<{ status?: string; type?: string }>;
}) {
  const searchParams = await props.searchParams;
  const { organization } = await getWorkspaceContext();
  const filterStatus = searchParams?.status || "all";

  let sql = `SELECT * FROM public.bookings WHERE organization_id = $1`;
  const params: unknown[] = [organization.id];

  if (filterStatus !== "all") {
    params.push(filterStatus);
    sql += ` AND status = $${params.length}`;
  }

  sql += ` ORDER BY scheduled_at DESC, created_at DESC`;

  const [bookingsRes, kpiRes] = await Promise.all([
    query<Booking>(sql, params),
    query<{
      total: string;
      active: string;
      completed: string;
      revenue: string;
    }>(
      `SELECT 
         count(*)::text as total,
         count(*) filter (where status in ('pending', 'confirmed', 'in_progress'))::text as active,
         count(*) filter (where status = 'completed')::text as completed,
         coalesce(sum(amount) filter (where status != 'cancelled'), 0)::text as revenue
       FROM public.bookings
       WHERE organization_id = $1`,
      [organization.id],
    ),
  ]);

  const bookings = bookingsRes.rows;
  const kpis = kpiRes.rows[0];
  const sym = organization.currency_symbol || "₹";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Taxi, Travels & Appointment Bookings</h1>
        <p className="text-sm text-slate-500">
          Manage taxi & fleet dispatches, tour packages, medical hospitality appointments, and interior site visits with 1-click invoicing.
        </p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Bookings</span>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900">{kpis.total}</p>
          <span className="mt-1 text-xs text-slate-500">All scheduled trips & visits</span>
        </div>

        <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-blue-700">Active / Upcoming</span>
          <p className="mt-1 font-mono text-2xl font-bold text-blue-700">{kpis.active}</p>
          <span className="mt-1 text-xs text-blue-600">Confirmed & in-progress</span>
        </div>

        <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">Completed</span>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-700">{kpis.completed}</p>
          <span className="mt-1 text-xs text-emerald-600">Finished trips / visits</span>
        </div>

        <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-indigo-700">Booking Value</span>
          <p className="mt-1 font-mono text-2xl font-bold text-indigo-700">
            {sym}{parseFloat(kpis.revenue).toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
          <span className="mt-1 text-xs text-indigo-600">Total fare & service value</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Bookings List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-100 pb-3 mb-4">
              {[
                { id: "all", label: "All" },
                { id: "confirmed", label: "Confirmed" },
                { id: "in_progress", label: "In Progress" },
                { id: "completed", label: "Completed" },
                { id: "cancelled", label: "Cancelled" },
              ].map((t) => (
                <a
                  key={t.id}
                  href={`/bookings?status=${t.id}`}
                  className={`rounded-lg px-3 py-1 text-xs font-medium transition ${
                    filterStatus === t.id
                      ? "bg-blue-600 text-white font-semibold"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {t.label}
                </a>
              ))}
            </div>

            <div className="space-y-3">
              {bookings.length === 0 ? (
                <div className="py-12 text-center text-slate-400">
                  <Car className="mx-auto h-8 w-8 mb-2 opacity-50" />
                  No bookings yet. Use the form on the right to create a taxi booking, tour, or appointment.
                </div>
              ) : (
                bookings.map((b) => (
                  <div key={b.id} className="rounded-xl border border-slate-200 p-4 hover:border-slate-300 transition">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-blue-600">{b.booking_number}</span>
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-700">
                            {b.booking_type.replace("_", " ")}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                              b.status === "completed"
                                ? "bg-emerald-100 text-emerald-800"
                                : b.status === "in_progress"
                                ? "bg-amber-100 text-amber-800"
                                : b.status === "cancelled"
                                ? "bg-red-100 text-red-700"
                                : "bg-blue-100 text-blue-800"
                            }`}
                          >
                            {b.status.replace("_", " ")}
                          </span>
                        </div>

                        <h3 className="text-sm font-bold text-slate-900">
                          {b.customer_name}{" "}
                          <span className="font-mono text-xs font-semibold text-indigo-700 ml-2">
                            {sym}{Number(b.amount).toLocaleString()}
                          </span>
                        </h3>

                        {(b.pickup_or_location || b.dropoff_or_destination) && (
                          <p className="text-xs text-slate-600 flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            <span>
                              {b.pickup_or_location || "—"}
                              {b.dropoff_or_destination ? ` → ${b.dropoff_or_destination}` : ""}
                            </span>
                          </p>
                        )}

                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {new Date(b.scheduled_at).toLocaleString()}
                          </span>
                          {b.assigned_resource && <span>Assigned: <strong>{b.assigned_resource}</strong></span>}
                          <span className="flex items-center gap-1">
                            <Users className="h-3 w-3" /> {b.guests_or_passengers} pax
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {b.customer_phone && (
                          <a
                            href={`https://wa.me/${b.customer_phone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
                              `Hello ${b.customer_name}, your booking ${b.booking_number} (${b.booking_type.replace("_", " ")}) is ${b.status}. Scheduled: ${new Date(b.scheduled_at).toLocaleString()}. ${b.assigned_resource ? "Assigned: " + b.assigned_resource : ""}`,
                            )}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            WhatsApp
                          </a>
                        )}

                        {b.status === "confirmed" && (
                          <form action={updateBookingStatus.bind(null, b.id, "in_progress")}>
                            <Button type="submit" variant="outline" size="sm" className="h-7 text-xs">
                              Start
                            </Button>
                          </form>
                        )}

                        {b.status !== "completed" && b.status !== "cancelled" && (
                          <form action={convertBookingToInvoice.bind(null, b.id)}>
                            <Button type="submit" size="sm" className="h-7 bg-blue-600 hover:bg-blue-700 text-white text-xs">
                              <Receipt className="h-3 w-3 mr-1" />
                              Bill / Invoice
                            </Button>
                          </form>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* New Booking Form */}
        <div className="lg:col-span-1">
          <Card className="border-slate-200 shadow-xs sticky top-4">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold text-slate-800">New Booking / Dispatch</CardTitle>
              <CardDescription className="text-xs">
                Create a taxi trip, tour booking, clinic appointment, or site visit.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form action={createBooking} className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="booking_type" className="text-xs font-semibold">Booking Type *</Label>
                  <select
                    id="booking_type"
                    name="booking_type"
                    defaultValue="taxi"
                    className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs shadow-xs focus:outline-none"
                  >
                    {BOOKING_TYPES.map((bt) => (
                      <option key={bt.value} value={bt.value}>{bt.label}</option>
                    ))}
                  </select>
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
                  <Label htmlFor="pickup_or_location" className="text-xs font-semibold">Pickup / Clinic / Site Address</Label>
                  <Input id="pickup_or_location" name="pickup_or_location" placeholder="Airport Terminal 2 / Site A" className="text-xs" />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="dropoff_or_destination" className="text-xs font-semibold">Dropoff / Destination / Room</Label>
                  <Input id="dropoff_or_destination" name="dropoff_or_destination" placeholder="City Center / Hotel / Ward" className="text-xs" />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label htmlFor="scheduled_at" className="text-xs font-semibold">Date & Time *</Label>
                    <Input
                      id="scheduled_at"
                      name="scheduled_at"
                      type="datetime-local"
                      required
                      defaultValue={new Date().toISOString().slice(0, 16)}
                      className="text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="guests_or_passengers" className="text-xs font-semibold">Pax / Guests</Label>
                    <Input id="guests_or_passengers" name="guests_or_passengers" type="number" min="1" defaultValue="1" className="text-xs" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label htmlFor="assigned_resource" className="text-xs font-semibold">Vehicle / Driver / Staff</Label>
                    <Input id="assigned_resource" name="assigned_resource" placeholder="Innova MH-01 / Dr. Rao" className="text-xs" />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="amount" className="text-xs font-semibold">Fare / Fee ({sym})</Label>
                    <Input id="amount" name="amount" type="number" step="any" min="0" defaultValue="0" className="text-xs font-mono" />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="notes" className="text-xs font-semibold">Notes</Label>
                  <Input id="notes" name="notes" placeholder="Flight no, special instructions..." className="text-xs" />
                </div>

                <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs">
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  Confirm Booking
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
