import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { startOfDay, endOfDay, startOfMonth } from "date-fns";

export async function GET() {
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
      where: {
        status: "DELIVERED",
        deliveredAt: { gte: monthStart },
      },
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

  return NextResponse.json({
    pendingRepairs,
    todayAppointments,
    monthRevenue: revenueResult._sum.actualCost ?? 0,
    lowStockParts: Number(lowStockResult[0]?.count ?? 0),
    recentTickets,
    todayApptList,
  });
}
