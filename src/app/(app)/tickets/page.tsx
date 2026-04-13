"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Plus, Search, Loader2 } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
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
import { TicketStatusBadge, PriorityBadge } from "@/components/StatusBadge";
import { cn, formatDate, formatCurrency } from "@/lib/utils";
import { TICKET_STATUSES, TICKET_STATUS_LABELS, PRIORITIES, PRIORITY_LABELS } from "@/lib/constants";

interface Ticket {
  id: number;
  ticketNumber: string;
  deviceBrand: string;
  deviceModel: string;
  status: string;
  priority: string;
  estimatedCost: number | null;
  actualCost: number | null;
  updatedAt: string;
  customer: { name: string; phone: string };
  technician: { name: string } | null;
}

interface Customer { id: number; name: string; phone: string }
interface Technician { id: number; name: string }

function TicketForm({
  customers,
  technicians,
  onSaved,
}: {
  customers: Customer[];
  technicians: Technician[];
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    customerId: "", technicianId: "",
    deviceBrand: "", deviceModel: "",
    issueDescription: "", priority: "NORMAL",
    estimatedCost: "", depositPaid: "",
  });
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error();
      toast.success("Repair ticket created");
      onSaved();
    } catch {
      toast.error("Failed to create ticket");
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
          <Input value={form.deviceModel} onChange={(e) => setForm({ ...form, deviceModel: e.target.value })} placeholder="iPhone 14 Pro" required />
        </div>
        <div className="col-span-2 space-y-1.5">
          <label className="text-sm font-medium text-slate-700">Issue Description *</label>
          <textarea
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            rows={3}
            value={form.issueDescription}
            onChange={(e) => setForm({ ...form, issueDescription: e.target.value })}
            placeholder="Describe the problem..."
            required
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-slate-700">Priority</label>
          <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v ?? "NORMAL" })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {PRIORITIES.map((p) => (
                <SelectItem key={p} value={p}>{PRIORITY_LABELS[p]}</SelectItem>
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
          <label className="text-sm font-medium text-slate-700">Estimated Cost</label>
          <Input type="number" step="0.01" value={form.estimatedCost} onChange={(e) => setForm({ ...form, estimatedCost: e.target.value })} placeholder="0.00" />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-slate-700">Deposit Paid</label>
          <Input type="number" step="0.01" value={form.depositPaid} onChange={(e) => setForm({ ...form, depositPaid: e.target.value })} placeholder="0.00" />
        </div>
      </div>
      <div className="flex justify-end pt-2">
        <Button type="submit" disabled={saving || !form.customerId}>
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Create Ticket
        </Button>
      </div>
    </form>
  );
}

export default function TicketsPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);

  async function load() {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (statusFilter !== "all") params.set("status", statusFilter);
    const [ticketRes, custRes, techRes] = await Promise.all([
      fetch(`/api/tickets?${params}`),
      fetch("/api/customers"),
      fetch("/api/technicians"),
    ]);
    setTickets(await ticketRes.json());
    setCustomers(await custRes.json());
    setTechnicians(await techRes.json());
    setLoading(false);
  }

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [search, statusFilter]);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input className="pl-9" placeholder="Search tickets, customers…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v ?? "all")}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {TICKET_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>{TICKET_STATUS_LABELS[s]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button onClick={() => setDialogOpen(true)} className="ml-auto">
          <Plus className="mr-2 h-4 w-4" />
          New Ticket
        </Button>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-slate-100 bg-slate-50">
            <tr>
              <th className="px-5 py-3.5 text-left font-medium text-slate-500">Ticket #</th>
              <th className="px-5 py-3.5 text-left font-medium text-slate-500">Customer</th>
              <th className="px-5 py-3.5 text-left font-medium text-slate-500">Device</th>
              <th className="px-5 py-3.5 text-left font-medium text-slate-500">Status</th>
              <th className="px-5 py-3.5 text-left font-medium text-slate-500">Priority</th>
              <th className="px-5 py-3.5 text-left font-medium text-slate-500">Technician</th>
              <th className="px-5 py-3.5 text-left font-medium text-slate-500">Est. Cost</th>
              <th className="px-5 py-3.5 text-left font-medium text-slate-500">Updated</th>
              <th className="px-5 py-3.5" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {loading ? (
              <tr><td colSpan={9} className="py-10 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-slate-400" /></td></tr>
            ) : tickets.length === 0 ? (
              <tr><td colSpan={9} className="py-10 text-center text-slate-400">No tickets found</td></tr>
            ) : (
              tickets.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3.5">
                    <Link href={`/tickets/${t.id}`} className="font-mono text-xs font-semibold text-blue-600 hover:underline">
                      {t.ticketNumber}
                    </Link>
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="font-medium text-slate-900">{t.customer.name}</p>
                    <p className="text-xs text-slate-400">{t.customer.phone}</p>
                  </td>
                  <td className="px-5 py-3.5 text-slate-700">{t.deviceBrand} {t.deviceModel}</td>
                  <td className="px-5 py-3.5"><TicketStatusBadge status={t.status} /></td>
                  <td className="px-5 py-3.5"><PriorityBadge priority={t.priority} /></td>
                  <td className="px-5 py-3.5 text-slate-600">{t.technician?.name ?? <span className="text-slate-400">Unassigned</span>}</td>
                  <td className="px-5 py-3.5 text-slate-700">{formatCurrency(t.actualCost ?? t.estimatedCost)}</td>
                  <td className="px-5 py-3.5 text-slate-500 text-xs">{formatDate(t.updatedAt)}</td>
                  <td className="px-5 py-3.5">
                    <Link href={`/tickets/${t.id}`} className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>Open</Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader><DialogTitle>New Repair Ticket</DialogTitle></DialogHeader>
          <TicketForm
            customers={customers}
            technicians={technicians}
            onSaved={() => { setDialogOpen(false); load(); }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
