import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { syncTechnicianForWorker } from "@/lib/sync-technician";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const worker = await prisma.worker.findUnique({
    where: { id: Number(id) },
    select: { id: true, name: true, username: true, phone: true, role: true, active: true, notificationsEnabled: true, createdAt: true },
  });
  if (!worker) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(worker);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { name, username, password, phone, role, active, notificationsEnabled } = await req.json();

    const data: Record<string, unknown> = {};
    if (name !== undefined) data.name = name;
    if (username !== undefined) data.username = username;
    if (phone !== undefined) data.phone = phone || null;
    if (role !== undefined) data.role = role;
    if (active !== undefined) data.active = active;
    if (notificationsEnabled !== undefined) data.notificationsEnabled = notificationsEnabled;
    if (password) data.password = await hashPassword(password);

    const worker = await prisma.worker.update({
      where: { id: Number(id) },
      data,
      select: { id: true, name: true, username: true, phone: true, role: true, active: true, notificationsEnabled: true, createdAt: true },
    });

    // Keep linked Technician record in sync
    await syncTechnicianForWorker(worker.id);

    return NextResponse.json(worker);
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;

    // Deactivate linked Technician instead of hard-deleting (preserves ticket history)
    const tech = await prisma.technician.findUnique({ where: { workerId: Number(id) } });
    if (tech) {
      await prisma.technician.update({ where: { id: tech.id }, data: { active: false, workerId: null } });
    }

    await prisma.worker.delete({ where: { id: Number(id) } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
