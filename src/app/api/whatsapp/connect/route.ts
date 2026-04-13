import { NextResponse } from "next/server";
import { connectWhatsApp } from "@/lib/whatsapp";

export async function POST() {
  try {
    await connectWhatsApp();
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to connect";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
