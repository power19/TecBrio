"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowLeft, Phone, Mail, MapPin, Loader2, ClipboardList, Calendar } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TicketStatusBadge, ApptStatusBadge } from "@/components/StatusBadge";
import { cn, formatDate, formatDateTime, formatCurrency } from "@/lib/utils";

interface Customer {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  address: string | null;
  notes: string | null;
  createdAt: string;
  tickets: Array<{
    id: number;
    ticketNumber: string;
    deviceBrand: string;
    deviceModel: string;
    status: string;
    priority: string;
    actualCost: number | null;
    estimatedCost: number | null;
    createdAt: string;
    technician: { name: string } | null;
  }>;
  appointments: Array<{
    id: number;
    deviceBrand: string;
    deviceModel: string;
    issue: string;
    scheduledAt: string;
    status: string;
    technician: { name: string } | null;
  }>;
}

export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", email: "", address: "", notes: "" });

  async function load() {
    setLoading(true);
    const res = await fetch(`/api/customers/${id}`);
    if (!res.ok) { router.push("/customers"); return; }
    const data = await res.json();
    setCustomer(data);
    setForm({ name: data.name, phone: data.phone, email: data.email ?? "", address: data.address ?? "", notes: data.notes ?? "" });
    setLoading(false);
  }

  useEffect(() => { load(); }, [id]);

  async function save() {
    const res = await fetch(`/api/customers/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      toast.success("Customer updated");
      setEditing(false);
      load();
    } else {
      toast.error("Failed to update");
    }
  }

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>;
  if (!customer) return null;

  const totalSpent = customer.tickets
    .filter((t) => t.status === "DELIVERED")
    .reduce((sum, t) => sum + (t.actualCost ?? 0), 0);

  return (
    <div className="space-y-6">
      {/* Back */}
      <Link href="/customers" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "-ml-2")}>
        <ArrowLeft size={16} className="mr-1" /> Customers
      </Link>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: Info card */}
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-600 text-white font-bold text-base">
                {customer.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()}
              </div>
              <div>
                {editing ? (
                  <Input
                    className="text-base font-semibold"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                ) : (
                  <p className="text-base font-semibold text-slate-900">{customer.name}</p>
                )}
                <p className="text-xs text-slate-500">Customer since {formatDate(customer.createdAt)}</p>
              </div>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="flex items-center gap-2 text-slate-600">
                <Phone size={14} className="text-slate-400 shrink-0" />
                {editing ? (
                  <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="h-7 text-sm" />
                ) : (
                  <span>{customer.phone}</span>
                )}
              </div>
              <div className="flex items-center gap-2 text-slate-600">
                <Mail size={14} className="text-slate-400 shrink-0" />
                {editing ? (
                  <Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="h-7 text-sm" placeholder="Email" />
                ) : (
                  <span>{customer.email ?? "—"}</span>
                )}
              </div>
              <div className="flex items-start gap-2 text-slate-600">
                <MapPin size={14} className="text-slate-400 shrink-0 mt-0.5" />
                {editing ? (
                  <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="h-7 text-sm" placeholder="Address" />
                ) : (
                  <span>{customer.address ?? "—"}</span>
                )}
              </div>
            </div>

            {editing && (
              <div className="mt-3 space-y-1.5">
                <label className="text-xs font-medium text-slate-500">Notes</label>
                <textarea
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={3}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </div>
            )}

            <div className="mt-4 flex gap-2">
              {editing ? (
                <>
                  <Button size="sm" onClick={save}>Save</Button>
                  <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
                </>
              ) : (
                <Button size="sm" variant="outline" onClick={() => setEditing(true)}>Edit Info</Button>
              )}
            </div>
          </div>

          {/* Stats */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">Stats</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Total Repairs</span>
                <span className="font-medium">{customer.tickets.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total Appointments</span>
                <span className="font-medium">{customer.appointments.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total Spent</span>
                <span className="font-medium text-emerald-600">{formatCurrency(totalSpent)}</span>
              </div>
            </div>
            {customer.notes && (
              <div className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                <p className="font-medium mb-0.5">Notes</p>
                <p>{customer.notes}</p>
              </div>
            )}
          </div>
        </div>

        {/* Right: Tabs */}
        <div className="lg:col-span-2">
          <Tabs defaultValue="tickets">
            <TabsList className="mb-4">
              <TabsTrigger value="tickets" className="gap-1.5">
                <ClipboardList size={14} /> Repair Tickets ({customer.tickets.length})
              </TabsTrigger>
              <TabsTrigger value="appointments" className="gap-1.5">
                <Calendar size={14} /> Appointments ({customer.appointments.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="tickets">
              <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="border-b border-slate-100 bg-slate-50">
                    <tr>
                      <th className="px-5 py-3 text-left font-medium text-slate-500">Ticket</th>
                      <th className="px-5 py-3 text-left font-medium text-slate-500">Device</th>
                      <th className="px-5 py-3 text-left font-medium text-slate-500">Status</th>
                      <th className="px-5 py-3 text-left font-medium text-slate-500">Cost</th>
                      <th className="px-5 py-3 text-left font-medium text-slate-500">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {customer.tickets.length === 0 ? (
                      <tr><td colSpan={5} className="py-8 text-center text-slate-400">No tickets</td></tr>
                    ) : customer.tickets.map((t) => (
                      <tr key={t.id} className="hover:bg-slate-50">
                        <td className="px-5 py-3">
                          <Link href={`/tickets/${t.id}`} className="font-mono text-xs font-medium text-blue-600 hover:underline">
                            {t.ticketNumber}
                          </Link>
                        </td>
                        <td className="px-5 py-3 text-slate-700">{t.deviceBrand} {t.deviceModel}</td>
                        <td className="px-5 py-3"><TicketStatusBadge status={t.status} /></td>
                        <td className="px-5 py-3 text-slate-700">{formatCurrency(t.actualCost ?? t.estimatedCost)}</td>
                        <td className="px-5 py-3 text-slate-500">{formatDate(t.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </TabsContent>

            <TabsContent value="appointments">
              <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="border-b border-slate-100 bg-slate-50">
                    <tr>
                      <th className="px-5 py-3 text-left font-medium text-slate-500">Device</th>
                      <th className="px-5 py-3 text-left font-medium text-slate-500">Issue</th>
                      <th className="px-5 py-3 text-left font-medium text-slate-500">Date</th>
                      <th className="px-5 py-3 text-left font-medium text-slate-500">Status</th>
                      <th className="px-5 py-3 text-left font-medium text-slate-500">Technician</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {customer.appointments.length === 0 ? (
                      <tr><td colSpan={5} className="py-8 text-center text-slate-400">No appointments</td></tr>
                    ) : customer.appointments.map((a) => (
                      <tr key={a.id} className="hover:bg-slate-50">
                        <td className="px-5 py-3 text-slate-700">{a.deviceBrand} {a.deviceModel}</td>
                        <td className="px-5 py-3 text-slate-600">{a.issue}</td>
                        <td className="px-5 py-3 text-slate-500">{formatDateTime(a.scheduledAt)}</td>
                        <td className="px-5 py-3"><ApptStatusBadge status={a.status} /></td>
                        <td className="px-5 py-3 text-slate-600">{a.technician?.name ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
