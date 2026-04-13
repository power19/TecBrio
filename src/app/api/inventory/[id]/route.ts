import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const part = await prisma.part.findUnique({ where: { id: parseInt(id) } });
  if (!part) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(part);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { quantityAdjust, name, sku, category, compatible, quantity, minQuantity, costPrice, sellPrice, supplier, location } = body;

    let data: Record<string, unknown>;

    if (quantityAdjust != null) {
      // Inline ±1 adjustment
      data = { quantity: { increment: Number(quantityAdjust) } };
    } else {
      // Full update from form
      data = {
        name,
        sku,
        category,
        compatible: compatible || null,
        quantity: quantity != null ? parseInt(String(quantity)) : undefined,
        minQuantity: minQuantity != null ? parseInt(String(minQuantity)) : undefined,
        costPrice: costPrice != null ? parseFloat(String(costPrice)) : undefined,
        sellPrice: sellPrice != null ? parseFloat(String(sellPrice)) : undefined,
        supplier: supplier || null,
        location: location || null,
      };
      // Remove undefined keys so Prisma doesn't try to update them
      Object.keys(data).forEach((k) => data[k] === undefined && delete data[k]);
    }

    const part = await prisma.part.update({ where: { id: parseInt(id) }, data });
    return NextResponse.json(part);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Update failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await prisma.part.delete({ where: { id: parseInt(id) } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Cannot delete part used in repair tickets" }, { status: 409 });
  }
}
