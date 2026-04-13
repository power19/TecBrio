import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const status = req.nextUrl.searchParams.get("status");
  const technicianId = req.nextUrl.searchParams.get("technicianId");
  const date = req.nextUrl.searchParams.get("date");

  let dateFilter = {};
  if (date) {
    const d = new Date(date);
    const start = new Date(d.setHours(0, 0, 0, 0));
    const end = new Date(d.setHours(23, 59, 59, 999));
    dateFilter = { scheduledAt: { gte: start, lte: end } };
  }

  const appointments = await prisma.appointment.findMany({
    where: {
      ...(status ? { status } : {}),
      ...(technicianId ? { technicianId: parseInt(technicianId) } : {}),
      ...dateFilter,
    },
    include: { customer: true, technician: true },
    orderBy: { scheduledAt: "desc" },
  });

  return NextResponse.json(appointments);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const {
    customerId, technicianId,
    deviceBrand, deviceModel, issue,
    scheduledAt, duration, status, notes,
  } = body;

  if (!customerId || !deviceBrand || !deviceModel || !issue || !scheduledAt) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const appointment = await prisma.appointment.create({
    data: {
      customerId: parseInt(customerId),
      technicianId: technicianId ? parseInt(technicianId) : null,
      deviceBrand,
      deviceModel,
      issue,
      scheduledAt: new Date(scheduledAt),
      duration: duration ?? 60,
      status: status ?? "SCHEDULED",
      notes,
    },
    include: { customer: true, technician: true },
  });

  return NextResponse.json(appointment, { status: 201 });
}
