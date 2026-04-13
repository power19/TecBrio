import { cn } from "@/lib/utils";
import {
  TICKET_STATUS_LABELS,
  TICKET_STATUS_COLORS,
  APPT_STATUS_LABELS,
  APPT_STATUS_COLORS,
  PRIORITY_LABELS,
  PRIORITY_COLORS,
} from "@/lib/constants";

export function TicketStatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        TICKET_STATUS_COLORS[status] ?? "bg-slate-100 text-slate-600"
      )}
    >
      {TICKET_STATUS_LABELS[status] ?? status}
    </span>
  );
}

export function ApptStatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        APPT_STATUS_COLORS[status] ?? "bg-slate-100 text-slate-600"
      )}
    >
      {APPT_STATUS_LABELS[status] ?? status}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        PRIORITY_COLORS[priority] ?? "bg-slate-100 text-slate-600"
      )}
    >
      {PRIORITY_LABELS[priority] ?? priority}
    </span>
  );
}
