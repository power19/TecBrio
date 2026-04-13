import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import * as XLSX from "xlsx";

// Expected columns (case-insensitive, flexible header matching)
const COL_MAP: Record<string, string> = {
  name: "name", part: "name", "part name": "name",
  sku: "sku", "part number": "sku", "part#": "sku",
  category: "category", cat: "category",
  compatible: "compatible", compatibility: "compatible", "compatible with": "compatible",
  quantity: "quantity", qty: "quantity", stock: "quantity",
  "min quantity": "minQuantity", "min qty": "minQuantity", minimum: "minQuantity", "min stock": "minQuantity",
  "cost price": "costPrice", cost: "costPrice", "purchase price": "costPrice",
  "sell price": "sellPrice", "sale price": "sellPrice", price: "sellPrice", "selling price": "sellPrice",
  supplier: "supplier", vendor: "supplier",
  location: "location", "bin location": "location", shelf: "location",
};

function normalizeHeader(header: string): string {
  return COL_MAP[header.toLowerCase().trim()] ?? "";
}

function toNum(v: unknown, fallback = 0): number {
  const n = Number(v);
  return isNaN(n) ? fallback : n;
}

function toStr(v: unknown): string {
  return v == null ? "" : String(v).trim();
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    const ext = file.name.split(".").pop()?.toLowerCase();
    if (!["xlsx", "xls", "csv"].includes(ext ?? "")) {
      return NextResponse.json({ error: "Only .xlsx, .xls, or .csv files are supported" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const workbook = XLSX.read(buffer, { type: "buffer" });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 }) as unknown[][];

    if (rows.length < 2) {
      return NextResponse.json({ error: "File appears to be empty" }, { status: 400 });
    }

    // Parse header row
    const headers = (rows[0] as unknown[]).map((h) => normalizeHeader(String(h ?? "")));

    let imported = 0;
    let skipped = 0;
    const errors: string[] = [];

    for (let i = 1; i < rows.length; i++) {
      const row = rows[i] as unknown[];
      const data: Record<string, unknown> = {};
      headers.forEach((field, idx) => {
        if (field) data[field] = row[idx];
      });

      const name = toStr(data.name);
      const sku = toStr(data.sku);

      if (!name || !sku) {
        skipped++;
        continue;
      }

      const category = toStr(data.category) || "General";
      const partData = {
        name,
        sku,
        category,
        compatible: toStr(data.compatible) || null,
        quantity: toNum(data.quantity, 0),
        minQuantity: toNum(data.minQuantity, 5),
        costPrice: toNum(data.costPrice, 0),
        sellPrice: toNum(data.sellPrice, 0),
        supplier: toStr(data.supplier) || null,
        location: toStr(data.location) || null,
      };

      try {
        await prisma.part.upsert({
          where: { sku },
          create: partData,
          update: {
            name: partData.name,
            category: partData.category,
            compatible: partData.compatible,
            quantity: partData.quantity,
            minQuantity: partData.minQuantity,
            costPrice: partData.costPrice,
            sellPrice: partData.sellPrice,
            supplier: partData.supplier,
            location: partData.location,
          },
        });
        imported++;
      } catch (err) {
        errors.push(`Row ${i + 1} (${sku}): ${err instanceof Error ? err.message : "unknown error"}`);
        skipped++;
      }
    }

    return NextResponse.json({ ok: true, imported, skipped, errors: errors.slice(0, 10) });
  } catch (err) {
    console.error("Import error:", err);
    return NextResponse.json({ error: "Failed to process file" }, { status: 500 });
  }
}
