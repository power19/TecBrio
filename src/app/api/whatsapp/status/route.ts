import { NextResponse } from "next/server";
import { getWAState } from "@/lib/whatsapp";

export async function GET() {
  return NextResponse.json(getWAState());
}
