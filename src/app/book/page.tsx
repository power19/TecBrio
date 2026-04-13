"use client";

import { useState } from "react";
import { Wrench, CheckCircle2, Loader2, Calendar, Smartphone, User, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Step = "form" | "success";

const DEVICE_BRANDS = ["Apple", "Samsung", "Google", "OnePlus", "Motorola", "LG", "Sony", "Other"];

export default function BookPage() {
  const [step, setStep] = useState<Step>("form");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    deviceBrand: "",
    deviceModel: "",
    issue: "",
    scheduledAt: "",
    notes: "",
  });

  function set(key: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
    setError(null);
  }

  // Minimum booking time: 1 hour from now
  const minDateTime = new Date(Date.now() + 60 * 60 * 1000).toISOString().slice(0, 16);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        return;
      }
      setStep("success");
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 px-4 py-12">
      <div className="mx-auto max-w-lg">
        {/* Header */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600 shadow-lg">
            <Wrench className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900">Tecbrio</h1>
          <p className="mt-1 text-slate-500">Cell Phone Repair & Service</p>
        </div>

        {step === "success" ? (
          <SuccessCard name={form.name} onNew={() => { setStep("form"); setForm({ name: "", phone: "", deviceBrand: "", deviceModel: "", issue: "", scheduledAt: "", notes: "" }); }} />
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <h2 className="mb-1 text-xl font-semibold text-slate-900">Book an Appointment</h2>
            <p className="mb-6 text-sm text-slate-500">Fill in your details and we&apos;ll get your device fixed.</p>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Contact info */}
              <div className="rounded-xl bg-slate-50 p-4 space-y-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5" /> Your Contact Info
                </p>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-slate-700">Full Name *</label>
                  <Input
                    value={form.name}
                    onChange={(e) => set("name", e.target.value)}
                    placeholder="John Smith"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-slate-700">
                    Phone Number * <span className="text-slate-400 font-normal">(we&apos;ll notify you via WhatsApp)</span>
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      className="pl-9"
                      value={form.phone}
                      onChange={(e) => set("phone", e.target.value)}
                      placeholder="+1 555-000-0000"
                      type="tel"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Device info */}
              <div className="rounded-xl bg-slate-50 p-4 space-y-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Smartphone className="h-3.5 w-3.5" /> Device Information
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-slate-700">Brand *</label>
                    <select
                      className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={form.deviceBrand}
                      onChange={(e) => set("deviceBrand", e.target.value)}
                      required
                    >
                      <option value="">Select brand</option>
                      {DEVICE_BRANDS.map((b) => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-slate-700">Model *</label>
                    <Input
                      value={form.deviceModel}
                      onChange={(e) => set("deviceModel", e.target.value)}
                      placeholder="iPhone 14, S23…"
                      required
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-slate-700">What&apos;s the issue? *</label>
                  <textarea
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows={3}
                    value={form.issue}
                    onChange={(e) => set("issue", e.target.value)}
                    placeholder="Cracked screen, won't charge, camera not working…"
                    required
                  />
                </div>
              </div>

              {/* Date/time */}
              <div className="rounded-xl bg-slate-50 p-4 space-y-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" /> Preferred Date & Time
                </p>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-slate-700">Date & Time *</label>
                  <Input
                    type="datetime-local"
                    value={form.scheduledAt}
                    onChange={(e) => set("scheduledAt", e.target.value)}
                    min={minDateTime}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-slate-700">Additional Notes</label>
                  <textarea
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows={2}
                    value={form.notes}
                    onChange={(e) => set("notes", e.target.value)}
                    placeholder="Any other details we should know…"
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Book Appointment
              </Button>
            </form>

            <p className="mt-4 text-center text-xs text-slate-400">
              We&apos;ll confirm your appointment and send updates via WhatsApp.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function SuccessCard({ name, onNew }: { name: string; onNew: () => void }) {
  return (
    <div className="rounded-2xl border border-green-200 bg-white p-8 shadow-sm text-center">
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
        <CheckCircle2 className="h-8 w-8 text-green-600" />
      </div>
      <h2 className="text-xl font-semibold text-slate-900">You&apos;re all set, {name.split(" ")[0]}!</h2>
      <p className="mt-2 text-slate-500">
        Your appointment request has been received. Our team will confirm it shortly and send you updates via WhatsApp.
      </p>
      <div className="mt-6 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
        <p>📱 Keep your phone nearby — we&apos;ll reach out to you on WhatsApp.</p>
      </div>
      <Button variant="outline" className="mt-6" onClick={onNew}>
        Book another appointment
      </Button>
    </div>
  );
}
