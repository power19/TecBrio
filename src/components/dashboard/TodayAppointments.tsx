import Link from "next/link";
import { APPT_STATUS_LABELS, APPT_STATUS_COLORS } from "@/lib/constants";
import { formatTime, cn } from "@/lib/utils";
import { ArrowRight, Smartphone } from "lucide-react";

interface Appointment {
  id: number;
  deviceBrand: string;
  deviceModel: string;
  issue: string;
  scheduledAt: string;
  status: string;
  customer: { name: string };
  technician: { name: string } | null;
}

export function TodayAppointments({ appointments }: { appointments: Appointment[] }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <h2 className="font-semibold text-slate-900">Today&apos;s Appointments</h2>
        <Link
          href="/appointments"
          className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
        >
          View all <ArrowRight size={12} />
        </Link>
      </div>
      <div className="divide-y divide-slate-50">
        {appointments.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-400">No appointments today</p>
        ) : (
          appointments.map((a) => (
            <Link
              key={a.id}
              href={`/appointments/${a.id}`}
              className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-slate-50"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 shrink-0">
                <Smartphone size={16} className="text-slate-500" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-800">
                  {a.customer.name}
                </p>
                <p className="truncate text-xs text-slate-500">
                  {a.deviceBrand} {a.deviceModel} — {a.issue}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1 shrink-0">
                <span className="text-xs font-medium text-slate-700">
                  {formatTime(a.scheduledAt)}
                </span>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-xs font-medium",
                    APPT_STATUS_COLORS[a.status]
                  )}
                >
                  {APPT_STATUS_LABELS[a.status]}
                </span>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
