import { NextRequest, NextResponse } from "next/server";
import { sendWhatsAppMessage } from "@/lib/whatsapp";

export async function POST(req: NextRequest) {
  try {
    const { phone, message } = await req.json();
    if (!phone) return NextResponse.json({ error: "Phone required" }, { status: 400 });
    await sendWhatsAppMessage(phone, message ?? "Hello from Tecbrio! This is a test notification. ✅");
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to send";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
