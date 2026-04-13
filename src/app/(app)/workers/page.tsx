"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Loader2, Users, ShieldCheck, Wrench, Pencil, Trash2 } from "lucide-react";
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

interface Worker {
  id: number;
  name: string;
  username: string;
  phone: string | null;
  role: string;
  active: boolean;
  notificationsEnabled: boolean;
  createdAt: string;
}

const ROLES = ["ADMIN", "TECHNICIAN", "RECEPTIONIST"];
const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Admin",
  TECHNICIAN: "Technician",
  RECEPTIONIST: "Receptionist",
};

const ROLE_COLORS: Record<string, string> = {
  ADMIN: "bg-purple-100 text-purple-700",
  TECHNICIAN: "bg-blue-100 text-blue-700",
  RECEPTIONIST: "bg-green-100 text-green-700",
};

function RoleBadge({ role }: { role: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${ROLE_COLORS[role] ?? "bg-slate-100 text-slate-700"}`}>
      {role === "ADMIN" ? <ShieldCheck className="h-3 w-3" /> : <Wrench className="h-3 w-3" />}
      {ROLE_LABELS[role] ?? role}
    </span>
  );
}

function WorkerForm({
  initial,
  onSaved,
  onCancel,
}: {
  initial?: Worker | null;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState({
    name: initial?.name ?? "",
    username: initial?.username ?? "",
    password: "",
    phone: initial?.phone ?? "",
    role: initial?.role ?? "TECHNICIAN",
  });
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const url = initial ? `/api/workers/${initial.id}` : "/api/workers";
      const method = initial ? "PUT" : "POST";
      const body: Record<string, string> = { name: form.name, username: form.username, phone: form.phone, role: form.role };
      if (form.password) body.password = form.password;
      if (!initial) body.password = form.password;

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Failed to save worker");
        return;
      }
      toast.success(initial ? "Worker updated" : "Worker created");
      onSaved();
    } catch {
      toast.error("Failed to save worker");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-slate-700">Full Name *</label>
          <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="John Smith" required />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-slate-700">Username *</label>
          <Input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} placeholder="jsmith" required />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-slate-700">{initial ? "New Password" : "Password *"}</label>
          <Input
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder={initial ? "Leave blank to keep current" : "••••••••"}
            required={!initial}
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-slate-700">Phone</label>
          <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="555-0100" />
        </div>
        <div className="col-span-2 space-y-1.5">
          <label className="text-sm font-medium text-slate-700">Role</label>
          <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v ?? "TECHNICIAN" })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {ROLES.map((r) => (
                <SelectItem key={r} value={r}>{ROLE_LABELS[r]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {initial ? "Update Worker" : "Create Worker"}
        </Button>
      </div>
    </form>
  );
}

export default function WorkersPage() {
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Worker | null>(null);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/workers");
    setWorkers(await res.json());
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function toggleActive(w: Worker) {
    await fetch(`/api/workers/${w.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !w.active }),
    });
    toast.success(w.active ? "Worker deactivated" : "Worker activated");
    load();
  }

  async function toggleNotifications(w: Worker) {
    await fetch(`/api/workers/${w.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notificationsEnabled: !w.notificationsEnabled }),
    });
    load();
  }

  async function handleDelete(w: Worker) {
    if (!confirm(`Delete worker "${w.name}"? This cannot be undone.`)) return;
    const res = await fetch(`/api/workers/${w.id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Worker deleted");
      load();
    } else {
      toast.error("Failed to delete worker");
    }
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-800">Workers</h2>
          <p className="text-sm text-slate-500">Manage staff accounts and permissions</p>
        </div>
        <Button onClick={() => { setEditing(null); setDialogOpen(true); }}>
          <Plus className="mr-2 h-4 w-4" />
          New Worker
        </Button>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-slate-100 bg-slate-50">
            <tr>
              <th className="px-5 py-3.5 text-left font-medium text-slate-500">Name</th>
              <th className="px-5 py-3.5 text-left font-medium text-slate-500">Username</th>
              <th className="px-5 py-3.5 text-left font-medium text-slate-500">Phone</th>
              <th className="px-5 py-3.5 text-left font-medium text-slate-500">Role</th>
              <th className="px-5 py-3.5 text-left font-medium text-slate-500">Status</th>
              <th className="px-5 py-3.5 text-left font-medium text-slate-500">Notifications</th>
              <th className="px-5 py-3.5" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {loading ? (
              <tr><td colSpan={7} className="py-10 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-slate-400" /></td></tr>
            ) : workers.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-16 text-center">
                  <Users className="mx-auto mb-3 h-8 w-8 text-slate-300" />
                  <p className="text-slate-400">No workers found</p>
                </td>
              </tr>
            ) : (
              workers.map((w) => (
                <tr key={w.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3.5">
                    <p className="font-medium text-slate-900">{w.name}</p>
                  </td>
                  <td className="px-5 py-3.5 font-mono text-slate-600">{w.username}</td>
                  <td className="px-5 py-3.5 text-slate-600">{w.phone ?? <span className="text-slate-400">—</span>}</td>
                  <td className="px-5 py-3.5"><RoleBadge role={w.role} /></td>
                  <td className="px-5 py-3.5">
                    <button
                      onClick={() => toggleActive(w)}
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium cursor-pointer transition-colors ${
                        w.active ? "bg-green-100 text-green-700 hover:bg-green-200" : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                      }`}
                    >
                      {w.active ? "Active" : "Inactive"}
                    </button>
                  </td>
                  <td className="px-5 py-3.5">
                    <button
                      onClick={() => toggleNotifications(w)}
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium cursor-pointer transition-colors ${
                        w.notificationsEnabled ? "bg-blue-100 text-blue-700 hover:bg-blue-200" : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                      }`}
                    >
                      {w.notificationsEnabled ? "Enabled" : "Disabled"}
                    </button>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex gap-1 justify-end">
                      <Button variant="ghost" size="sm" onClick={() => { setEditing(w); setDialogOpen(true); }}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="sm" className="text-red-500 hover:text-red-600" onClick={() => handleDelete(w)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Worker" : "New Worker"}</DialogTitle>
          </DialogHeader>
          <WorkerForm
            initial={editing}
            onSaved={() => { setDialogOpen(false); load(); }}
            onCancel={() => setDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
