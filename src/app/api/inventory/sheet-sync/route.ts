import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSetting } from "@/lib/settings";
import * as XLSX from "xlsx";

// Flexible column header mapping (same as file import)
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

function normalizeHeader(h: string): string {
  return COL_MAP[h.toLowerCase().trim()] ?? "";
}

function toNum(v: unknown, fallback = 0): number {
  const n = Number(v);
  return isNaN(n) ? fallback : n;
}

function toStr(v: unknown): string {
  return v == null ? "" : String(v).trim();
}

/**
 * Convert a Google Sheets URL (any format) to a CSV export URL.
 * Supports share URLs, edit URLs, and direct CSV export URLs.
 */
function toCSVUrl(url: string): string {
  // Already a CSV export link
  if (url.includes("export?format=csv") || url.includes("output=csv")) return url;

  // Extract spreadsheet ID
  const match = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (!match) throw new Error("Could not parse Google Sheets URL");

  const sheetId = match[1];

  // Extract gid (sheet tab) if present
  const gidMatch = url.match(/[#&?]gid=(\d+)/);
  const gid = gidMatch ? `&gid=${gidMatch[1]}` : "";

  return `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv${gid}`;
}

export async function POST() {
  const sheetUrl = getSetting("inventorySheetUrl");

  if (!sheetUrl) {
    return NextResponse.json({ error: "No Google Sheet URL configured. Set it in Inventory settings." }, { status: 400 });
  }

  try {
    const csvUrl = toCSVUrl(sheetUrl);

    const response = await fetch(csvUrl, {
      headers: { "User-Agent": "Mozilla/5.0" },
      redirect: "follow",
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: `Failed to fetch sheet (HTTP ${response.status}). Make sure the sheet is shared as "Anyone with the link can view".` },
        { status: 502 }
      );
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    const workbook = XLSX.read(buffer, { type: "buffer" });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 }) as unknown[][];

    if (rows.length < 2) {
      return NextResponse.json({ error: "Sheet appears to be empty" }, { status: 400 });
    }

    const headers = (rows[0] as unknown[]).map((h) => normalizeHeader(String(h ?? "")));

    let updated = 0;
    let skipped = 0;
    const errors: string[] = [];

    for (let i = 1; i < rows.length; i++) {
      const row = rows[i] as unknown[];
      const data: Record<string, unknown> = {};
      headers.forEach((field, idx) => { if (field) data[field] = row[idx]; });

      const name = toStr(data.name);
      const sku = toStr(data.sku);
      if (!name || !sku) { skipped++; continue; }

      const partData = {
        name,
        sku,
        category: toStr(data.category) || "General",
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
        updated++;
      } catch (err) {
        errors.push(`Row ${i + 1} (${sku}): ${err instanceof Error ? err.message : "unknown"}`);
        skipped++;
      }
    }

    return NextResponse.json({ ok: true, updated, skipped, errors: errors.slice(0, 10), syncedAt: new Date().toISOString() });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Sync failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
