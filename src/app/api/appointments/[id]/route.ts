import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const appointment = await prisma.appointment.findUnique({
    where: { id: parseInt(id) },
    include: { customer: true, technician: true, ticket: true },
  });
  if (!appointment) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(appointment);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const {
    technicianId, deviceBrand, deviceModel, issue,
    scheduledAt, duration, status, notes, customerId,
  } = body;

  const data: Record<string, unknown> = {};
  if (customerId !== undefined) data.customerId = parseInt(customerId);
  if (technicianId !== undefined) data.technicianId = technicianId ? parseInt(technicianId) : null;
  if (deviceBrand !== undefined) data.deviceBrand = deviceBrand;
  if (deviceModel !== undefined) data.deviceModel = deviceModel;
  if (issue !== undefined) data.issue = issue;
  if (scheduledAt !== undefined) data.scheduledAt = new Date(scheduledAt);
  if (duration !== undefined) data.duration = duration;
  if (status !== undefined) data.status = status;
  if (notes !== undefined) data.notes = notes;

  const appointment = await prisma.appointment.update({
    where: { id: parseInt(id) },
    data,
    include: { customer: true, technician: true },
  });

  return NextResponse.json(appointment);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await prisma.appointment.update({
    where: { id: parseInt(id) },
    data: { status: "CANCELLED" },
  });
  return NextResponse.json({ ok: true });
}
