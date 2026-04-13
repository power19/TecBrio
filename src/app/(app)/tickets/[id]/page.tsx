"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import {
  ArrowLeft, Loader2, Save, Plus, Trash2, ChevronDown,
} from "lucide-react";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { TicketStatusBadge, PriorityBadge } from "@/components/StatusBadge";
import { cn, formatCurrency, formatDateTime } from "@/lib/utils";
import {
  TICKET_STATUSES, TICKET_STATUS_LABELS,
  PRIORITIES, PRIORITY_LABELS,
} from "@/lib/constants";

interface TicketPart {
  id: number;
  quantity: number;
  priceEach: number;
  part: { id: number; name: string; sku: string };
}

interface Ticket {
  id: number;
  ticketNumber: string;
  deviceBrand: string;
  deviceModel: string;
  deviceColor: string | null;
  serialNumber: string | null;
  issueDescription: string;
  diagnosticNotes: string | null;
  status: string;
  priority: string;
  estimatedCost: number | null;
  actualCost: number | null;
  depositPaid: number | null;
  receivedAt: string;
  estimatedReady: string | null;
  completedAt: string | null;
  deliveredAt: string | null;
  customer: { id: number; name: string; phone: string; email: string | null };
  technician: { id: number; name: string } | null;
  parts: TicketPart[];
}

interface Part { id: number; name: string; sku: string; sellPrice: number; quantity: number }
interface Technician { id: number; name: string }

export default function TicketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [parts, setParts] = useState<Part[]>([]);
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Edit state
  const [diagnosticNotes, setDiagnosticNotes] = useState("");
  const [issueDescription, setIssueDescription] = useState("");
  const [estimatedCost, setEstimatedCost] = useState("");
  const [actualCost, setActualCost] = useState("");
  const [depositPaid, setDepositPaid] = useState("");
  const [deviceColor, setDeviceColor] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [selectedTech, setSelectedTech] = useState("");
  const [priority, setPriority] = useState("NORMAL");

  // Part add state
  const [addPartId, setAddPartId] = useState("");
  const [addPartQty, setAddPartQty] = useState("1");
  const [addingPart, setAddingPart] = useState(false);

  async function load() {
    const [ticketRes, partsRes, techRes] = await Promise.all([
      fetch(`/api/tickets/${id}`),
      fetch("/api/inventory"),
      fetch("/api/technicians"),
    ]);
    if (!ticketRes.ok) { router.push("/tickets"); return; }
    const t = await ticketRes.json();
    setTicket(t);
    setDiagnosticNotes(t.diagnosticNotes ?? "");
    setIssueDescription(t.issueDescription ?? "");
    setEstimatedCost(t.estimatedCost != null ? String(t.estimatedCost) : "");
    setActualCost(t.actualCost != null ? String(t.actualCost) : "");
    setDepositPaid(t.depositPaid != null ? String(t.depositPaid) : "");
    setDeviceColor(t.deviceColor ?? "");
    setSerialNumber(t.serialNumber ?? "");
    setSelectedTech(t.technician ? String(t.technician.id) : "");
    setPriority(t.priority);
    setParts(await partsRes.json());
    setTechnicians(await techRes.json());
    setLoading(false);
  }

  useEffect(() => { load(); }, [id]);

  async function updateField(data: Record<string, unknown>) {
    const res = await fetch(`/api/tickets/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      const updated = await res.json();
      setTicket(updated);
      return true;
    }
    return false;
  }

  async function changeStatus(status: string) {
    const ok = await updateField({ status });
    if (ok) toast.success(`Status updated to ${TICKET_STATUS_LABELS[status]}`);
    else toast.error("Failed to update status");
  }

  async function saveDetails() {
    setSaving(true);
    const ok = await updateField({
      diagnosticNotes,
      issueDescription,
      estimatedCost,
      actualCost,
      depositPaid,
      deviceColor,
      serialNumber,
      technicianId: selectedTech || null,
      priority,
    });
    setSaving(false);
    if (ok) toast.success("Ticket saved");
    else toast.error("Failed to save");
  }

  async function addPart() {
    if (!addPartId) return;
    setAddingPart(true);
    const p = parts.find((x) => x.id === parseInt(addPartId));
    if (!p) { setAddingPart(false); return; }
    const ok = await updateField({ addPart: { partId: addPartId, quantity: addPartQty, priceEach: p.sellPrice } });
    if (ok) { toast.success("Part added"); setAddPartId(""); setAddPartQty("1"); }
    else toast.error("Failed to add part");
    setAddingPart(false);
  }

  async function removePart(partId: number) {
    const ok = await updateField({ removePart: partId });
    if (ok) toast.success("Part removed");
    else toast.error("Failed");
  }

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>;
  if (!ticket) return null;

  const partsTotal = ticket.parts.reduce((sum, tp) => sum + tp.quantity * tp.priceEach, 0);
  const balance = (ticket.actualCost ?? partsTotal) - (ticket.depositPaid ?? 0);
  const availableParts = parts.filter((p) => !ticket.parts.find((tp) => tp.part.id === p.id));

  return (
    <div className="space-y-6">
      {/* Back + header */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <Link href="/tickets" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "-ml-2")}>
          <ArrowLeft size={16} className="mr-1" /> Repair Tickets
        </Link>
        <Button onClick={saveDetails} disabled={saving}>
          {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
          Save Changes
        </Button>
      </div>

      {/* Title row */}
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-bold text-slate-900 font-mono">{ticket.ticketNumber}</h2>
        <DropdownMenu>
          <DropdownMenuTrigger className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "gap-1 p-1 h-auto")}>
            <TicketStatusBadge status={ticket.status} />
            <ChevronDown size={12} className="text-slate-400" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            {TICKET_STATUSES.map((s) => (
              <DropdownMenuItem key={s} onClick={() => changeStatus(s)} className={ticket.status === s ? "font-medium" : ""}>
                {TICKET_STATUS_LABELS[s]}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <Link href={`/customers/${ticket.customer.id}`} className="text-sm text-blue-600 hover:underline">
          {ticket.customer.name}
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main column */}
        <div className="lg:col-span-2 space-y-4">
          {/* Device & Issue */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="font-semibold text-slate-800 mb-4">Device & Issue</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">Brand</label>
                <p className="text-sm font-medium text-slate-900">{ticket.deviceBrand}</p>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">Model</label>
                <p className="text-sm font-medium text-slate-900">{ticket.deviceModel}</p>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">Color</label>
                <Input value={deviceColor} onChange={(e) => setDeviceColor(e.target.value)} placeholder="Space Black" className="h-8 text-sm" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">Serial #</label>
                <Input value={serialNumber} onChange={(e) => setSerialNumber(e.target.value)} placeholder="XXXXX" className="h-8 text-sm" />
              </div>
              <div className="col-span-2 space-y-1.5">
                <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">Issue Description</label>
                <textarea
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={3}
                  value={issueDescription}
                  onChange={(e) => setIssueDescription(e.target.value)}
                />
              </div>
              <div className="col-span-2 space-y-1.5">
                <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">Diagnostic Notes</label>
                <textarea
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={3}
                  value={diagnosticNotes}
                  onChange={(e) => setDiagnosticNotes(e.target.value)}
                  placeholder="Internal notes about the diagnosis…"
                />
              </div>
            </div>
          </div>

          {/* Parts */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="font-semibold text-slate-800 mb-4">Parts Used</h3>
            {ticket.parts.length === 0 ? (
              <p className="text-sm text-slate-400 mb-3">No parts added yet</p>
            ) : (
              <table className="w-full text-sm mb-3">
                <thead className="border-b border-slate-100">
                  <tr>
                    <th className="pb-2 text-left font-medium text-slate-500">Part</th>
                    <th className="pb-2 text-center font-medium text-slate-500">Qty</th>
                    <th className="pb-2 text-right font-medium text-slate-500">Price Each</th>
                    <th className="pb-2 text-right font-medium text-slate-500">Total</th>
                    <th className="pb-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {ticket.parts.map((tp) => (
                    <tr key={tp.id}>
                      <td className="py-2 text-slate-800">{tp.part.name} <span className="text-xs text-slate-400">({tp.part.sku})</span></td>
                      <td className="py-2 text-center text-slate-600">{tp.quantity}</td>
                      <td className="py-2 text-right text-slate-600">{formatCurrency(tp.priceEach)}</td>
                      <td className="py-2 text-right font-medium text-slate-900">{formatCurrency(tp.quantity * tp.priceEach)}</td>
                      <td className="py-2 pl-2">
                        <Button variant="ghost" size="icon" className="h-6 w-6 text-red-500 hover:text-red-600" onClick={() => removePart(tp.part.id)}>
                          <Trash2 size={12} />
                        </Button>
                      </td>
                    </tr>
                  ))}
                  <tr className="border-t border-slate-200 font-semibold">
                    <td colSpan={3} className="pt-2 text-slate-700">Parts Total</td>
                    <td className="pt-2 text-right text-slate-900">{formatCurrency(partsTotal)}</td>
                    <td />
                  </tr>
                </tbody>
              </table>
            )}

            {/* Add part */}
            {availableParts.length > 0 && (
              <div className="flex items-end gap-2 pt-2 border-t border-slate-100">
                <div className="flex-1 space-y-1.5">
                  <label className="text-xs font-medium text-slate-500">Add Part</label>
                  <Select value={addPartId} onValueChange={(v) => setAddPartId(v ?? "")}>
                    <SelectTrigger className="h-8 text-sm"><SelectValue placeholder="Select part…" /></SelectTrigger>
                    <SelectContent>
                      {availableParts.map((p) => (
                        <SelectItem key={p.id} value={String(p.id)}>
                          {p.name} — {formatCurrency(p.sellPrice)} (stock: {p.quantity})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="w-20 space-y-1.5">
                  <label className="text-xs font-medium text-slate-500">Qty</label>
                  <Input className="h-8 text-sm" type="number" min="1" value={addPartQty} onChange={(e) => setAddPartQty(e.target.value)} />
                </div>
                <Button size="sm" className="h-8" onClick={addPart} disabled={!addPartId || addingPart}>
                  {addingPart ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Side column */}
        <div className="space-y-4">
          {/* Assignment */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="font-semibold text-slate-800 mb-4">Assignment</h3>
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">Priority</label>
                <Select value={priority} onValueChange={(v) => setPriority(v ?? "NORMAL")}>
                  <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PRIORITIES.map((p) => (
                      <SelectItem key={p} value={p}>{PRIORITY_LABELS[p]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">Technician</label>
                <Select value={selectedTech} onValueChange={(v) => setSelectedTech(v ?? "")}>
                  <SelectTrigger className="h-8 text-sm"><SelectValue placeholder="Unassigned" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">Unassigned</SelectItem>
                    {technicians.map((t) => (
                      <SelectItem key={t.id} value={String(t.id)}>{t.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Financials */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="font-semibold text-slate-800 mb-4">Financials</h3>
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">Estimated Cost</label>
                <Input className="h-8 text-sm" type="number" step="0.01" value={estimatedCost} onChange={(e) => setEstimatedCost(e.target.value)} placeholder="0.00" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">Actual Cost</label>
                <Input className="h-8 text-sm" type="number" step="0.01" value={actualCost} onChange={(e) => setActualCost(e.target.value)} placeholder="0.00" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">Deposit Paid</label>
                <Input className="h-8 text-sm" type="number" step="0.01" value={depositPaid} onChange={(e) => setDepositPaid(e.target.value)} placeholder="0.00" />
              </div>
              <div className="border-t border-slate-100 pt-3 space-y-1.5">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Parts Total</span>
                  <span className="font-medium">{formatCurrency(partsTotal)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Balance Due</span>
                  <span className={`font-semibold ${balance > 0 ? "text-red-600" : "text-emerald-600"}`}>
                    {formatCurrency(balance)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Timeline */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="font-semibold text-slate-800 mb-3">Timeline</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Received</span>
                <span className="text-xs text-slate-700">{formatDateTime(ticket.receivedAt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Est. Ready</span>
                <span className="text-xs text-slate-700">{formatDateTime(ticket.estimatedReady)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Completed</span>
                <span className="text-xs text-slate-700">{formatDateTime(ticket.completedAt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Delivered</span>
                <span className="text-xs text-slate-700">{formatDateTime(ticket.deliveredAt)}</span>
              </div>
            </div>
          </div>

          {/* Current priority display */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="font-semibold text-slate-800 mb-3">Customer</h3>
            <Link href={`/customers/${ticket.customer.id}`} className="text-sm font-medium text-blue-600 hover:underline">
              {ticket.customer.name}
            </Link>
            <p className="text-sm text-slate-500">{ticket.customer.phone}</p>
            {ticket.customer.email && <p className="text-xs text-slate-400">{ticket.customer.email}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
