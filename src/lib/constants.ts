export const TICKET_STATUS_LABELS: Record<string, string> = {
  RECEIVED: "Received",
  DIAGNOSED: "Diagnosed",
  WAITING_PARTS: "Waiting Parts",
  IN_PROGRESS: "In Progress",
  READY: "Ready for Pickup",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  WARRANTY: "Warranty Return",
};

export const TICKET_STATUS_COLORS: Record<string, string> = {
  RECEIVED: "bg-slate-100 text-slate-700",
  DIAGNOSED: "bg-blue-100 text-blue-700",
  WAITING_PARTS: "bg-amber-100 text-amber-700",
  IN_PROGRESS: "bg-orange-100 text-orange-700",
  READY: "bg-green-100 text-green-700",
  DELIVERED: "bg-emerald-100 text-emerald-700",
  CANCELLED: "bg-red-100 text-red-700",
  WARRANTY: "bg-purple-100 text-purple-700",
};

export const APPT_STATUS_LABELS: Record<string, string> = {
  SCHEDULED: "Scheduled",
  CONFIRMED: "Confirmed",
  IN_PROGRESS: "In Progress",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  NO_SHOW: "No Show",
};

export const APPT_STATUS_COLORS: Record<string, string> = {
  SCHEDULED: "bg-blue-100 text-blue-700",
  CONFIRMED: "bg-green-100 text-green-700",
  IN_PROGRESS: "bg-orange-100 text-orange-700",
  COMPLETED: "bg-emerald-100 text-emerald-700",
  CANCELLED: "bg-red-100 text-red-700",
  NO_SHOW: "bg-slate-100 text-slate-600",
};

export const PRIORITY_LABELS: Record<string, string> = {
  LOW: "Low",
  NORMAL: "Normal",
  HIGH: "High",
  URGENT: "Urgent",
};

export const PRIORITY_COLORS: Record<string, string> = {
  LOW: "bg-slate-100 text-slate-600",
  NORMAL: "bg-blue-100 text-blue-600",
  HIGH: "bg-orange-100 text-orange-700",
  URGENT: "bg-red-100 text-red-700",
};

export const TICKET_STATUSES = Object.keys(TICKET_STATUS_LABELS);
export const APPT_STATUSES = Object.keys(APPT_STATUS_LABELS);
export const PRIORITIES = Object.keys(PRIORITY_LABELS);
