import { NextRequest, NextResponse } from "next/server";
import { getSetting, setSetting } from "@/lib/settings";

export async function GET() {
  return NextResponse.json({
    inventorySheetUrl: getSetting("inventorySheetUrl") ?? "",
  });
}

export async function PUT(req: NextRequest) {
  const { inventorySheetUrl } = await req.json();
  setSetting("inventorySheetUrl", inventorySheetUrl ?? "");
  return NextResponse.json({ ok: true });
}
