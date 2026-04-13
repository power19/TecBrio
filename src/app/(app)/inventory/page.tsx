"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Plus, Search, AlertTriangle, Loader2, Minus, Pencil, Trash2, Upload, FileSpreadsheet, RefreshCw, Link2, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn, formatCurrency } from "@/lib/utils";

interface Part {
  id: number;
  name: string;
  sku: string;
  category: string;
  compatible: string | null;
  quantity: number;
  minQuantity: number;
  costPrice: number;
  sellPrice: number;
  supplier: string | null;
  location: string | null;
}

const EMPTY_FORM = {
  name: "", sku: "", category: "", compatible: "",
  quantity: "0", minQuantity: "5",
  costPrice: "", sellPrice: "",
  supplier: "", location: "",
};

function PartForm({
  initial,
  onSaved,
  onCancel,
}: {
  initial?: Part | null;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState(
    initial
      ? {
          name: initial.name, sku: initial.sku, category: initial.category,
          compatible: initial.compatible ?? "", quantity: String(initial.quantity),
          minQuantity: String(initial.minQuantity), costPrice: String(initial.costPrice),
          sellPrice: String(initial.sellPrice), supplier: initial.supplier ?? "",
          location: initial.location ?? "",
        }
      : EMPTY_FORM
  );
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const url = initial ? `/api/inventory/${initial.id}` : "/api/inventory";
      const method = initial ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          quantity: parseInt(form.quantity) || 0,
          minQuantity: parseInt(form.minQuantity) || 5,
          costPrice: parseFloat(form.costPrice) || 0,
          sellPrice: parseFloat(form.sellPrice) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Failed to save part");
        return;
      }
      toast.success(initial ? "Part updated" : "Part added");
      onSaved();
    } catch {
      toast.error("Failed to save part");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2 space-y-1.5">
          <label className="text-sm font-medium text-slate-700">Part Name *</label>
          <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="iPhone 14 Screen" required />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-slate-700">SKU *</label>
          <Input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} placeholder="SCR-IP14" required />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-slate-700">Category *</label>
          <Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Screen" required />
        </div>
        <div className="col-span-2 space-y-1.5">
          <label className="text-sm font-medium text-slate-700">Compatible With</label>
          <Input value={form.compatible} onChange={(e) => setForm({ ...form, compatible: e.target.value })} placeholder="iPhone 14, iPhone 14 Plus" />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-slate-700">Cost Price *</label>
          <Input type="number" step="0.01" min="0" value={form.costPrice} onChange={(e) => setForm({ ...form, costPrice: e.target.value })} placeholder="45.00" required />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-slate-700">Sell Price *</label>
          <Input type="number" step="0.01" min="0" value={form.sellPrice} onChange={(e) => setForm({ ...form, sellPrice: e.target.value })} placeholder="89.00" required />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-slate-700">Quantity</label>
          <Input type="number" min="0" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-slate-700">Min Quantity (alert threshold)</label>
          <Input type="number" min="0" value={form.minQuantity} onChange={(e) => setForm({ ...form, minQuantity: e.target.value })} />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-slate-700">Supplier</label>
          <Input value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} placeholder="Tech Parts Co." />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-slate-700">Shelf / Location</label>
          <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Shelf A3" />
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {initial ? "Update Part" : "Add Part"}
        </Button>
      </div>
    </form>
  );
}

function ImportDialog({ onImported }: { onImported: () => void }) {
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<{ imported: number; skipped: number; errors: string[] } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setResult(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/inventory/import", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Import failed");
        return;
      }
      setResult(data);
      toast.success(`Imported ${data.imported} parts`);
      onImported();
    } catch {
      toast.error("Import failed");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <Upload className="mr-2 h-4 w-4" />
        Import Excel / CSV
      </Button>

      <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setResult(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Import Inventory from Spreadsheet</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 p-6 text-center">
              <FileSpreadsheet className="mx-auto mb-3 h-10 w-10 text-slate-400" />
              <p className="text-sm font-medium text-slate-700">Upload your Excel or CSV file</p>
              <p className="mt-1 text-xs text-slate-500">Supports .xlsx, .xls, .csv (exported from Google Sheets)</p>
              <Button
                className="mt-4"
                variant="outline"
                disabled={uploading}
                onClick={() => inputRef.current?.click()}
              >
                {uploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                Choose File
              </Button>
              <input ref={inputRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleFile} />
            </div>

            <div className="rounded-lg bg-blue-50 p-3 text-xs text-blue-700 space-y-1">
              <p className="font-semibold">Expected column headers (flexible):</p>
              <p>Name / Part Name &bull; SKU / Part Number &bull; Category &bull; Compatible With</p>
              <p>Quantity / Qty &bull; Min Quantity &bull; Cost Price &bull; Sell Price</p>
              <p>Supplier / Vendor &bull; Location / Shelf</p>
              <p className="text-blue-500 mt-1">Parts are matched by SKU — existing parts will be updated.</p>
            </div>

            {result && (
              <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700 space-y-1">
                <p>✅ <strong>{result.imported}</strong> parts imported/updated</p>
                {result.skipped > 0 && <p>⚠️ {result.skipped} rows skipped (missing name or SKU)</p>}
                {result.errors.length > 0 && (
                  <div className="mt-2">
                    <p className="font-medium text-red-700">Errors:</p>
                    {result.errors.map((e, i) => <p key={i} className="text-xs text-red-600">{e}</p>)}
                  </div>
                )}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function SheetSyncPanel({ onSynced }: { onSynced: () => void }) {
  const [open, setOpen] = useState(false);
  const [sheetUrl, setSheetUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [lastResult, setLastResult] = useState<{ updated: number; skipped: number; syncedAt: string } | null>(null);

  useEffect(() => {
    fetch("/api/settings").then((r) => r.json()).then((d) => setSheetUrl(d.inventorySheetUrl ?? ""));
  }, []);

  async function saveUrl() {
    setSaving(true);
    await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ inventorySheetUrl: sheetUrl }),
    });
    setSaving(false);
    toast.success("Sheet URL saved");
  }

  async function syncNow() {
    setSyncing(true);
    try {
      const res = await fetch("/api/inventory/sheet-sync", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Sync failed");
        return;
      }
      setLastResult({ updated: data.updated, skipped: data.skipped, syncedAt: data.syncedAt });
      toast.success(`Synced ${data.updated} parts from Google Sheet`);
      onSynced();
    } catch {
      toast.error("Sync failed");
    } finally {
      setSyncing(false);
    }
  }

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <Link2 className="mr-2 h-4 w-4" />
        Google Sheet
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Settings2 className="h-5 w-5" /> Google Sheet Sync
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700">Google Sheet URL</label>
              <div className="flex gap-2">
                <Input
                  value={sheetUrl}
                  onChange={(e) => setSheetUrl(e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  className="flex-1"
                />
                <Button onClick={saveUrl} disabled={saving} variant="outline">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save"}
                </Button>
              </div>
              <p className="text-xs text-slate-500">
                Paste any Google Sheets URL. Make sure the sheet is set to <strong>Anyone with the link → Viewer</strong>.
              </p>
            </div>

            <div className="rounded-lg bg-blue-50 border border-blue-100 p-3 text-xs text-blue-700 space-y-1">
              <p className="font-semibold">How it works</p>
              <p>The app will fetch your sheet and update inventory quantities, prices, and details automatically. Parts are matched by SKU — new SKUs will be added.</p>
              <p className="mt-1">Column headers can be: <em>Name, SKU, Category, Compatible, Qty, Min Qty, Cost Price, Sell Price, Supplier, Location</em></p>
            </div>

            {lastResult && (
              <div className="rounded-lg bg-green-50 border border-green-200 p-3 text-sm text-green-700">
                <p>✅ <strong>{lastResult.updated}</strong> parts updated · {lastResult.skipped} skipped</p>
                <p className="text-xs text-green-600 mt-1">Last synced: {new Date(lastResult.syncedAt).toLocaleString()}</p>
              </div>
            )}

            <Button className="w-full" onClick={syncNow} disabled={syncing || !sheetUrl}>
              {syncing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
              Sync Now
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function InventoryPage() {
  const [parts, setParts] = useState<Part[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showLowStock, setShowLowStock] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Part | null>(null);

  const lowStockCount = parts.filter((p) => p.quantity < p.minQuantity).length;

  async function load() {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (showLowStock) params.set("lowStock", "true");
    const res = await fetch(`/api/inventory?${params}`);
    setParts(await res.json());
    setLoading(false);
  }

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, showLowStock]);

  async function adjustQty(id: number, delta: number) {
    const res = await fetch(`/api/inventory/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quantityAdjust: delta }),
    });
    if (res.ok) {
      const updated = await res.json();
      setParts((prev) => prev.map((p) => (p.id === id ? updated : p)));
    }
  }

  async function deletePart(part: Part) {
    if (!confirm(`Delete "${part.name}"? This cannot be undone.`)) return;
    const res = await fetch(`/api/inventory/${part.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error ?? "Failed to delete part");
      return;
    }
    toast.success("Part deleted");
    load();
  }

  function openEdit(part: Part) {
    setEditing(part);
    setDialogOpen(true);
  }

  function openNew() {
    setEditing(null);
    setDialogOpen(true);
  }

  return (
    <div className="space-y-4">
      {/* Low stock alert */}
      {lowStockCount > 0 && (
        <div className="flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm">
          <AlertTriangle size={16} className="text-amber-600 shrink-0" />
          <p className="text-amber-800">
            <span className="font-semibold">{lowStockCount} part{lowStockCount > 1 ? "s" : ""}</span> running low on stock.{" "}
            <button onClick={() => setShowLowStock(true)} className="underline font-medium">
              View low stock
            </button>
          </p>
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input className="pl-9" placeholder="Search parts…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Button
          variant={showLowStock ? "default" : "outline"}
          size="sm"
          onClick={() => setShowLowStock(!showLowStock)}
          className="gap-1.5"
        >
          <AlertTriangle size={14} />
          Low Stock {lowStockCount > 0 && <Badge variant="secondary">{lowStockCount}</Badge>}
        </Button>
        <div className="ml-auto flex gap-2">
          <SheetSyncPanel onSynced={load} />
          <ImportDialog onImported={load} />
          <Button onClick={openNew}>
            <Plus className="mr-2 h-4 w-4" />
            Add Part
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-slate-100 bg-slate-50">
            <tr>
              <th className="px-5 py-3.5 text-left font-medium text-slate-500">Part</th>
              <th className="px-5 py-3.5 text-left font-medium text-slate-500">SKU</th>
              <th className="px-5 py-3.5 text-left font-medium text-slate-500">Category</th>
              <th className="px-5 py-3.5 text-left font-medium text-slate-500">Compatible</th>
              <th className="px-5 py-3.5 text-center font-medium text-slate-500">Stock</th>
              <th className="px-5 py-3.5 text-left font-medium text-slate-500">Cost</th>
              <th className="px-5 py-3.5 text-left font-medium text-slate-500">Sell</th>
              <th className="px-5 py-3.5 text-left font-medium text-slate-500">Location</th>
              <th className="px-5 py-3.5" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {loading ? (
              <tr><td colSpan={9} className="py-10 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-slate-400" /></td></tr>
            ) : parts.length === 0 ? (
              <tr><td colSpan={9} className="py-10 text-center text-slate-400">No parts found</td></tr>
            ) : (
              parts.map((p) => {
                const isLow = p.quantity < p.minQuantity;
                return (
                  <tr key={p.id} className={cn("hover:bg-slate-50", isLow && "bg-amber-50/40")}>
                    <td className="px-5 py-3.5 font-medium text-slate-900">{p.name}</td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-500">{p.sku}</td>
                    <td className="px-5 py-3.5">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                        {p.category}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500 max-w-[160px] truncate">{p.compatible ?? "—"}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-center gap-1">
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => adjustQty(p.id, -1)} disabled={p.quantity === 0}>
                          <Minus size={12} />
                        </Button>
                        <span className={cn("w-8 text-center font-semibold tabular-nums", isLow ? "text-amber-600" : "text-slate-900")}>
                          {p.quantity}
                        </span>
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => adjustQty(p.id, 1)}>
                          <Plus size={12} />
                        </Button>
                      </div>
                      {isLow && <p className="text-center text-xs text-amber-600 mt-0.5">min {p.minQuantity}</p>}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{formatCurrency(p.costPrice)}</td>
                    <td className="px-5 py-3.5 font-medium text-slate-900">{formatCurrency(p.sellPrice)}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">{p.location ?? "—"}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex gap-1 justify-end">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(p)} title="Edit">
                          <Pencil size={14} />
                        </Button>
                        <Button variant="ghost" size="sm" className="text-red-500 hover:text-red-600 hover:bg-red-50" onClick={() => deletePart(p)} title="Delete">
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Part" : "Add Part"}</DialogTitle>
          </DialogHeader>
          <PartForm
            initial={editing}
            onSaved={() => { setDialogOpen(false); load(); }}
            onCancel={() => setDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
