import { NextResponse } from "next/server";
import { disconnectWhatsApp } from "@/lib/whatsapp";

export async function POST() {
  try {
    await disconnectWhatsApp();
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to disconnect";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
