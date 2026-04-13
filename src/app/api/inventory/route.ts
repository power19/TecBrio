import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const lowStock = req.nextUrl.searchParams.get("lowStock") === "true";
  const search = req.nextUrl.searchParams.get("search") ?? "";

  const parts = await prisma.part.findMany({
    where: {
      ...(search
        ? {
            OR: [
              { name: { contains: search } },
              { sku: { contains: search } },
              { category: { contains: search } },
              { compatible: { contains: search } },
            ],
          }
        : {}),
    },
    orderBy: { name: "asc" },
  });

  const filtered = lowStock ? parts.filter((p) => p.quantity < p.minQuantity) : parts;
  return NextResponse.json(filtered);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { name, sku, category, compatible, quantity, minQuantity, costPrice, sellPrice, supplier, location } = body;

  if (!name || !sku || !category) {
    return NextResponse.json({ error: "Name, SKU, and category are required" }, { status: 400 });
  }

  try {
    const part = await prisma.part.create({
      data: { name, sku, category, compatible, quantity: quantity ?? 0, minQuantity: minQuantity ?? 5, costPrice, sellPrice, supplier, location },
    });
    return NextResponse.json(part, { status: 201 });
  } catch {
    return NextResponse.json({ error: "SKU already exists" }, { status: 409 });
  }
}
