"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Search, Loader2, Calendar as CalIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ApptStatusBadge } from "@/components/StatusBadge";
import { formatDateTime } from "@/lib/utils";
import { APPT_STATUSES, APPT_STATUS_LABELS } from "@/lib/constants";

interface Appointment {
  id: number;
  deviceBrand: string;
  deviceModel: string;
  issue: string;
  scheduledAt: string;
  status: string;
  duration: number;
  notes: string | null;
  customer: { id: number; name: string; phone: string };
  technician: { id: number; name: string } | null;
}

interface Customer { id: number; name: string; phone: string }
interface Technician { id: number; name: string }

function AppointmentForm({
  customers,
  technicians,
  initial,
  onSaved,
}: {
  customers: Customer[];
  technicians: Technician[];
  initial?: Appointment | null;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    customerId: initial ? String(initial.customer.id) : "",
    technicianId: initial?.technician ? String(initial.technician.id) : "",
    deviceBrand: initial?.deviceBrand ?? "",
    deviceModel: initial?.deviceModel ?? "",
    issue: initial?.issue ?? "",
    scheduledAt: initial ? new Date(initial.scheduledAt).toISOString().slice(0, 16) : "",
    duration: String(initial?.duration ?? "60"),
    status: initial?.status ?? "SCHEDULED",
    notes: initial?.notes ?? "",
  });
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const url = initial ? `/api/appointments/${initial.id}` : "/api/appointments";
      const method = initial ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error();
      toast.success(initial ? "Appointment updated" : "Appointment created");
      onSaved();
    } catch {
      toast.error("Failed to save appointment");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2 space-y-1.5">
          <label className="text-sm font-medium text-slate-700">Customer *</label>
          <Select value={form.customerId} onValueChange={(v) => setForm({ ...form, customerId: v ?? "" })}>
            <SelectTrigger><SelectValue placeholder="Select customer" /></SelectTrigger>
            <SelectContent>
              {customers.map((c) => (
                <SelectItem key={c.id} value={String(c.id)}>{c.name} — {c.phone}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-slate-700">Device Brand *</label>
          <Input value={form.deviceBrand} onChange={(e) => setForm({ ...form, deviceBrand: e.target.value })} placeholder="Apple" required />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-slate-700">Device Model *</label>
          <Input value={form.deviceModel} onChange={(e) => setForm({ ...form, deviceModel: e.target.value })} placeholder="iPhone 15" required />
        </div>
        <div className="col-span-2 space-y-1.5">
          <label className="text-sm font-medium text-slate-700">Issue / Reason *</label>
          <Input value={form.issue} onChange={(e) => setForm({ ...form, issue: e.target.value })} placeholder="Screen replacement, battery, etc." required />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-slate-700">Date & Time *</label>
          <Input
            type="datetime-local"
            value={form.scheduledAt}
            onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })}
            required
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-slate-700">Duration (minutes)</label>
          <Select value={form.duration} onValueChange={(v) => setForm({ ...form, duration: v ?? "60" })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {["30", "45", "60", "90", "120"].map((d) => (
                <SelectItem key={d} value={d}>{d} min</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-slate-700">Technician</label>
          <Select value={form.technicianId} onValueChange={(v) => setForm({ ...form, technicianId: v ?? "" })}>
            <SelectTrigger><SelectValue placeholder="Unassigned" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="0">Unassigned</SelectItem>
              {technicians.map((t) => (
                <SelectItem key={t.id} value={String(t.id)}>{t.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-slate-700">Status</label>
          <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v ?? "SCHEDULED" })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {APPT_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>{APPT_STATUS_LABELS[s]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="col-span-2 space-y-1.5">
          <label className="text-sm font-medium text-slate-700">Notes</label>
          <textarea
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            rows={2}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder="Any additional notes…"
          />
        </div>
      </div>
      <div className="flex justify-end pt-2">
        <Button type="submit" disabled={saving || !form.customerId}>
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {initial ? "Update Appointment" : "Create Appointment"}
        </Button>
      </div>
    </form>
  );
}

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Appointment | null>(null);

  async function load() {
    setLoading(true);
    const params = new URLSearchParams();
    if (statusFilter !== "all") params.set("status", statusFilter);
    const [apptRes, custRes, techRes] = await Promise.all([
      fetch(`/api/appointments?${params}`),
      fetch("/api/customers"),
      fetch("/api/technicians"),
    ]);
    const all = await apptRes.json();
    setAppointments(
      search
        ? all.filter((a: Appointment) =>
            a.customer.name.toLowerCase().includes(search.toLowerCase()) ||
            a.deviceBrand.toLowerCase().includes(search.toLowerCase()) ||
            a.deviceModel.toLowerCase().includes(search.toLowerCase()) ||
            a.issue.toLowerCase().includes(search.toLowerCase())
          )
        : all
    );
    setCustomers(await custRes.json());
    setTechnicians(await techRes.json());
    setLoading(false);
  }

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [search, statusFilter]);

  async function cancel(id: number) {
    if (!confirm("Cancel this appointment?")) return;
    await fetch(`/api/appointments/${id}`, { method: "DELETE" });
    toast.success("Appointment cancelled");
    load();
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input className="pl-9" placeholder="Search appointments…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v ?? "all")}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {APPT_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>{APPT_STATUS_LABELS[s]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          className="ml-auto"
          onClick={() => { setEditing(null); setDialogOpen(true); }}
        >
          <Plus className="mr-2 h-4 w-4" />
          New Appointment
        </Button>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-slate-100 bg-slate-50">
            <tr>
              <th className="px-5 py-3.5 text-left font-medium text-slate-500">Date & Time</th>
              <th className="px-5 py-3.5 text-left font-medium text-slate-500">Customer</th>
              <th className="px-5 py-3.5 text-left font-medium text-slate-500">Device</th>
              <th className="px-5 py-3.5 text-left font-medium text-slate-500">Issue</th>
              <th className="px-5 py-3.5 text-left font-medium text-slate-500">Technician</th>
              <th className="px-5 py-3.5 text-left font-medium text-slate-500">Status</th>
              <th className="px-5 py-3.5" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {loading ? (
              <tr><td colSpan={7} className="py-10 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-slate-400" /></td></tr>
            ) : appointments.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-16 text-center">
                  <CalIcon className="mx-auto mb-3 h-8 w-8 text-slate-300" />
                  <p className="text-slate-400">No appointments found</p>
                </td>
              </tr>
            ) : (
              appointments.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3.5 text-slate-700 whitespace-nowrap">{formatDateTime(a.scheduledAt)}</td>
                  <td className="px-5 py-3.5">
                    <p className="font-medium text-slate-900">{a.customer.name}</p>
                    <p className="text-xs text-slate-400">{a.customer.phone}</p>
                  </td>
                  <td className="px-5 py-3.5 text-slate-700">{a.deviceBrand} {a.deviceModel}</td>
                  <td className="px-5 py-3.5 text-slate-600 max-w-[160px] truncate">{a.issue}</td>
                  <td className="px-5 py-3.5 text-slate-600">{a.technician?.name ?? <span className="text-slate-400">Unassigned</span>}</td>
                  <td className="px-5 py-3.5"><ApptStatusBadge status={a.status} /></td>
                  <td className="px-5 py-3.5">
                    <div className="flex gap-2 justify-end">
                      <Button variant="ghost" size="sm" onClick={() => { setEditing(a); setDialogOpen(true); }}>Edit</Button>
                      <Button variant="ghost" size="sm" className="text-red-500 hover:text-red-600" onClick={() => cancel(a.id)}>Cancel</Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Appointment" : "New Appointment"}</DialogTitle>
          </DialogHeader>
          <AppointmentForm
            customers={customers}
            technicians={technicians}
            initial={editing}
            onSaved={() => { setDialogOpen(false); load(); }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
