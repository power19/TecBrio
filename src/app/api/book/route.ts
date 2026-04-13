import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const { name, phone, deviceBrand, deviceModel, issue, scheduledAt, notes } = await req.json();

    if (!name || !phone || !deviceBrand || !deviceModel || !issue || !scheduledAt) {
      return NextResponse.json({ error: "All required fields must be filled in." }, { status: 400 });
    }

    // Normalise phone: keep digits, dashes, spaces, parens, +
    const cleanPhone = phone.trim();

    // Find or create the customer
    let customer = await prisma.customer.findUnique({ where: { phone: cleanPhone } });
    if (!customer) {
      customer = await prisma.customer.create({
        data: { name: name.trim(), phone: cleanPhone },
      });
    } else if (customer.name !== name.trim()) {
      // Update name if customer already exists but name differs
      customer = await prisma.customer.update({
        where: { phone: cleanPhone },
        data: { name: name.trim() },
      });
    }

    const appointment = await prisma.appointment.create({
      data: {
        customerId: customer.id,
        deviceBrand: deviceBrand.trim(),
        deviceModel: deviceModel.trim(),
        issue: issue.trim(),
        scheduledAt: new Date(scheduledAt),
        notes: notes?.trim() || null,
        status: "SCHEDULED",
      },
    });

    return NextResponse.json({ ok: true, appointmentId: appointment.id, customerId: customer.id }, { status: 201 });
  } catch (err) {
    console.error("Booking error:", err);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
