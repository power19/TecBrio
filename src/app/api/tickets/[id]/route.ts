import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendWhatsAppMessage, getWAState } from "@/lib/whatsapp";

async function trySendWhatsApp(phone: string, message: string) {
  try {
    const { status } = getWAState();
    if (status === "connected") {
      await sendWhatsAppMessage(phone, message);
    }
  } catch {
    // Non-fatal — log but don't fail the request
    console.error("WhatsApp send failed:", phone);
  }
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ticket = await prisma.repairTicket.findUnique({
    where: { id: parseInt(id) },
    include: {
      customer: true,
      technician: true,
      appointment: true,
      parts: { include: { part: true } },
    },
  });
  if (!ticket) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(ticket);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const numId = parseInt(id);
  const body = await req.json();

  const {
    status, technicianId, priority,
    diagnosticNotes, issueDescription,
    estimatedCost, actualCost, depositPaid,
    estimatedReady, deviceColor, serialNumber,
    addPart, removePart,
  } = body;

  // Handle part addition
  if (addPart) {
    const { partId, quantity, priceEach } = addPart;
    await prisma.ticketPart.upsert({
      where: { ticketId_partId: { ticketId: numId, partId: parseInt(partId) } },
      create: { ticketId: numId, partId: parseInt(partId), quantity: parseInt(quantity), priceEach: parseFloat(priceEach) },
      update: { quantity: parseInt(quantity), priceEach: parseFloat(priceEach) },
    });
    const ticket = await prisma.repairTicket.findUnique({
      where: { id: numId },
      include: { customer: true, technician: true, parts: { include: { part: true } } },
    });
    return NextResponse.json(ticket);
  }

  // Handle part removal
  if (removePart) {
    await prisma.ticketPart.delete({
      where: { ticketId_partId: { ticketId: numId, partId: parseInt(removePart) } },
    });
    const ticket = await prisma.repairTicket.findUnique({
      where: { id: numId },
      include: { customer: true, technician: true, parts: { include: { part: true } } },
    });
    return NextResponse.json(ticket);
  }

  // Fetch current ticket to detect status change
  const current = await prisma.repairTicket.findUnique({
    where: { id: numId },
    include: { customer: true },
  });
  if (!current) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Build update data
  const updateData: Record<string, unknown> = {};
  if (status !== undefined) updateData.status = status;
  if (technicianId !== undefined) updateData.technicianId = technicianId ? parseInt(technicianId) : null;
  if (priority !== undefined) updateData.priority = priority;
  if (diagnosticNotes !== undefined) updateData.diagnosticNotes = diagnosticNotes;
  if (issueDescription !== undefined) updateData.issueDescription = issueDescription;
  if (estimatedCost !== undefined) updateData.estimatedCost = estimatedCost ? parseFloat(estimatedCost) : null;
  if (actualCost !== undefined) updateData.actualCost = actualCost ? parseFloat(actualCost) : null;
  if (depositPaid !== undefined) updateData.depositPaid = depositPaid ? parseFloat(depositPaid) : null;
  if (estimatedReady !== undefined) updateData.estimatedReady = estimatedReady ? new Date(estimatedReady) : null;
  if (deviceColor !== undefined) updateData.deviceColor = deviceColor;
  if (serialNumber !== undefined) updateData.serialNumber = serialNumber;

  // Auto-set timestamps on status change
  if (status === "DELIVERED" && !updateData.deliveredAt) {
    updateData.deliveredAt = new Date();
  }
  if (status === "READY" && !updateData.completedAt) {
    updateData.completedAt = new Date();
  }

  const ticket = await prisma.repairTicket.update({
    where: { id: numId },
    data: updateData,
    include: { customer: true, technician: true, parts: { include: { part: true } } },
  });

  // Send WhatsApp notifications on key status transitions
  const customerPhone = current.customer.phone;
  const device = `${current.deviceBrand} ${current.deviceModel}`;
  const firstName = current.customer.name.split(" ")[0];

  if (status && status !== current.status) {
    if (status === "READY") {
      await trySendWhatsApp(
        customerPhone,
        `Hi ${firstName}! 🎉 Great news — your *${device}* is repaired and ready for pickup at Tecbrio. See you soon!`
      );
    } else if (status === "DELIVERED") {
      await trySendWhatsApp(
        customerPhone,
        `Hi ${firstName}! Thank you for choosing Tecbrio. Your *${device}* has been delivered. We hope you enjoy it! 😊`
      );
    } else if (status === "WAITING_PARTS") {
      await trySendWhatsApp(
        customerPhone,
        `Hi ${firstName}, just a quick update on your *${device}* — we're waiting on parts to arrive. We'll notify you as soon as repair begins. Thank you for your patience! 🙏`
      );
    }
  }

  return NextResponse.json(ticket);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await prisma.repairTicket.update({
    where: { id: parseInt(id) },
    data: { status: "CANCELLED" },
  });
  return NextResponse.json({ ok: true });
}
