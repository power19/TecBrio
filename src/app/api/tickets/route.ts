import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateTicketNumber } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const status = req.nextUrl.searchParams.get("status");
  const customerId = req.nextUrl.searchParams.get("customerId");
  const technicianId = req.nextUrl.searchParams.get("technicianId");
  const search = req.nextUrl.searchParams.get("search") ?? "";

  const tickets = await prisma.repairTicket.findMany({
    where: {
      ...(status ? { status } : {}),
      ...(customerId ? { customerId: parseInt(customerId) } : {}),
      ...(technicianId ? { technicianId: parseInt(technicianId) } : {}),
      ...(search
        ? {
            OR: [
              { ticketNumber: { contains: search } },
              { deviceBrand: { contains: search } },
              { deviceModel: { contains: search } },
              { customer: { name: { contains: search } } },
            ],
          }
        : {}),
    },
    include: {
      customer: true,
      technician: true,
      parts: { include: { part: true } },
    },
    orderBy: { updatedAt: "desc" },
  });

  return NextResponse.json(tickets);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const {
    customerId, technicianId, appointmentId,
    deviceBrand, deviceModel, deviceColor, serialNumber,
    issueDescription, diagnosticNotes, status, priority,
    estimatedCost, depositPaid, estimatedReady,
  } = body;

  if (!customerId || !deviceBrand || !deviceModel || !issueDescription) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const count = await prisma.repairTicket.count();
  const ticketNumber = generateTicketNumber(count);

  const ticket = await prisma.repairTicket.create({
    data: {
      ticketNumber,
      customerId: parseInt(customerId),
      technicianId: technicianId ? parseInt(technicianId) : null,
      appointmentId: appointmentId ? parseInt(appointmentId) : null,
      deviceBrand,
      deviceModel,
      deviceColor,
      serialNumber,
      issueDescription,
      diagnosticNotes,
      status: status ?? "RECEIVED",
      priority: priority ?? "NORMAL",
      estimatedCost: estimatedCost ? parseFloat(estimatedCost) : null,
      depositPaid: depositPaid ? parseFloat(depositPaid) : null,
      estimatedReady: estimatedReady ? new Date(estimatedReady) : null,
    },
    include: { customer: true, technician: true },
  });

  return NextResponse.json(ticket, { status: 201 });
}
