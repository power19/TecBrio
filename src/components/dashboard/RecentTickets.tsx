import Link from "next/link";
import { TICKET_STATUS_LABELS, TICKET_STATUS_COLORS, PRIORITY_COLORS, PRIORITY_LABELS } from "@/lib/constants";
import { formatDate, cn } from "@/lib/utils";
import { ArrowRight } from "lucide-react";

interface Ticket {
  id: number;
  ticketNumber: string;
  deviceBrand: string;
  deviceModel: string;
  status: string;
  priority: string;
  updatedAt: string;
  customer: { name: string };
}

export function RecentTickets({ tickets }: { tickets: Ticket[] }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <h2 className="font-semibold text-slate-900">Recent Tickets</h2>
        <Link
          href="/tickets"
          className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
        >
          View all <ArrowRight size={12} />
        </Link>
      </div>
      <div className="divide-y divide-slate-50">
        {tickets.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-400">No tickets yet</p>
        ) : (
          tickets.map((t) => (
            <Link
              key={t.id}
              href={`/tickets/${t.id}`}
              className="flex items-center justify-between px-5 py-3.5 transition-colors hover:bg-slate-50"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-medium text-slate-500">
                    {t.ticketNumber}
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-xs font-medium",
                      PRIORITY_COLORS[t.priority]
                    )}
                  >
                    {PRIORITY_LABELS[t.priority]}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-sm font-medium text-slate-800">
                  {t.customer.name} — {t.deviceBrand} {t.deviceModel}
                </p>
              </div>
              <div className="ml-4 flex flex-col items-end gap-1 shrink-0">
                <span
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-xs font-medium",
                    TICKET_STATUS_COLORS[t.status]
                  )}
                >
                  {TICKET_STATUS_LABELS[t.status]}
                </span>
                <span className="text-xs text-slate-400">{formatDate(t.updatedAt)}</span>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
