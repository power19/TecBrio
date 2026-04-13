import { prisma } from "@/lib/prisma";
import { startOfDay, endOfDay, startOfMonth } from "date-fns";
import { StatCard } from "@/components/dashboard/StatCard";
import { RecentTickets } from "@/components/dashboard/RecentTickets";
import { TodayAppointments } from "@/components/dashboard/TodayAppointments";
import { formatCurrency } from "@/lib/utils";
import {
  ClipboardList,
  Calendar,
  DollarSign,
  AlertTriangle,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);
  const monthStart = startOfMonth(now);

  const [
    pendingRepairs,
    todayAppointments,
    revenueResult,
    lowStockResult,
    recentTickets,
    todayApptList,
  ] = await Promise.all([
    prisma.repairTicket.count({
      where: { status: { notIn: ["DELIVERED", "CANCELLED"] } },
    }),
    prisma.appointment.count({
      where: {
        scheduledAt: { gte: todayStart, lte: todayEnd },
        status: { not: "CANCELLED" },
      },
    }),
    prisma.repairTicket.aggregate({
      _sum: { actualCost: true },
      where: { status: "DELIVERED", deliveredAt: { gte: monthStart } },
    }),
    prisma.$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(*) as count FROM "Part" WHERE quantity < "minQuantity"
    `,
    prisma.repairTicket.findMany({
      take: 5,
      orderBy: { updatedAt: "desc" },
      include: { customer: true, technician: true },
    }),
    prisma.appointment.findMany({
      where: {
        scheduledAt: { gte: todayStart, lte: todayEnd },
        status: { not: "CANCELLED" },
      },
      orderBy: { scheduledAt: "asc" },
      include: { customer: true, technician: true },
    }),
  ]);

  const monthRevenue = revenueResult._sum.actualCost ?? 0;
  const lowStockCount = Number(lowStockResult[0]?.count ?? 0);

  return (
    <div className="space-y-6">
      {/* Stats grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Pending Repairs"
          value={pendingRepairs}
          subtitle="Active repair tickets"
          icon={ClipboardList}
          iconColor="text-blue-600"
          iconBg="bg-blue-50"
        />
        <StatCard
          title="Today's Appointments"
          value={todayAppointments}
          subtitle="Scheduled for today"
          icon={Calendar}
          iconColor="text-violet-600"
          iconBg="bg-violet-50"
        />
        <StatCard
          title="Month Revenue"
          value={formatCurrency(monthRevenue)}
          subtitle="Delivered this month"
          icon={DollarSign}
          iconColor="text-emerald-600"
          iconBg="bg-emerald-50"
        />
        <StatCard
          title="Low Stock Parts"
          value={lowStockCount}
          subtitle={lowStockCount > 0 ? "Need restocking" : "All good"}
          icon={AlertTriangle}
          iconColor={lowStockCount > 0 ? "text-amber-600" : "text-slate-400"}
          iconBg={lowStockCount > 0 ? "bg-amber-50" : "bg-slate-50"}
        />
      </div>

      {/* Tables */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <TodayAppointments appointments={JSON.parse(JSON.stringify(todayApptList))} />
        <RecentTickets tickets={JSON.parse(JSON.stringify(recentTickets))} />
      </div>
    </div>
  );
}
