import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { syncTechnicianForWorker } from "@/lib/sync-technician";

export async function GET() {
  const workers = await prisma.worker.findMany({
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      name: true,
      username: true,
      phone: true,
      role: true,
      active: true,
      notificationsEnabled: true,
      createdAt: true,
    },
  });
  return NextResponse.json(workers);
}

export async function POST(req: NextRequest) {
  try {
    const { name, username, password, phone, role } = await req.json();

    if (!name || !username || !password) {
      return NextResponse.json({ error: "name, username, and password are required" }, { status: 400 });
    }

    const existing = await prisma.worker.findUnique({ where: { username } });
    if (existing) {
      return NextResponse.json({ error: "Username already taken" }, { status: 409 });
    }

    const hashed = await hashPassword(password);
    const worker = await prisma.worker.create({
      data: { name, username, password: hashed, phone: phone || null, role: role || "TECHNICIAN" },
      select: { id: true, name: true, username: true, phone: true, role: true, active: true, notificationsEnabled: true, createdAt: true },
    });

    // Auto-create Technician entry for eligible roles
    await syncTechnicianForWorker(worker.id);

    return NextResponse.json(worker, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
