import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import bcrypt from "bcryptjs";
import path from "path";

const dbPath = path.resolve(__dirname, "../dev.db");
const adapter = new PrismaBetterSqlite3({ url: dbPath });
const prisma = new PrismaClient({ adapter });

async function main() {
  // Technicians (upsert by phone to avoid duplicates on re-seed)
  const tech1 = await prisma.technician.upsert({
    where: { id: 1 },
    update: {},
    create: { name: "Marcus Rivera", phone: "555-0101", specialty: "iPhone / iOS devices" },
  });
  const tech2 = await prisma.technician.upsert({
    where: { id: 2 },
    update: {},
    create: { name: "Sara Kim", phone: "555-0102", specialty: "Samsung / Android" },
  });

  // Customers
  const customers = await Promise.all([
    prisma.customer.create({ data: { name: "James Carter", phone: "555-1001", email: "james@example.com" } }),
    prisma.customer.create({ data: { name: "Priya Patel", phone: "555-1002", email: "priya@example.com" } }),
    prisma.customer.create({ data: { name: "Tom Wilson", phone: "555-1003" } }),
    prisma.customer.create({ data: { name: "Aisha Okonkwo", phone: "555-1004", email: "aisha@example.com" } }),
  ]);

  // Parts inventory
  const parts = await Promise.all([
    prisma.part.create({ data: { name: "iPhone 14 Screen", sku: "SCR-IP14", category: "Screen", quantity: 8, minQuantity: 3, costPrice: 45, sellPrice: 89, compatible: "iPhone 14" } }),
    prisma.part.create({ data: { name: "Samsung S23 Battery", sku: "BAT-SS23", category: "Battery", quantity: 4, minQuantity: 5, costPrice: 18, sellPrice: 39, compatible: "Samsung Galaxy S23" } }),
    prisma.part.create({ data: { name: "USB-C Charging Port", sku: "PORT-USBC-01", category: "Charging Port", quantity: 15, minQuantity: 5, costPrice: 8, sellPrice: 24, compatible: "Universal" } }),
    prisma.part.create({ data: { name: "iPhone 13 Battery", sku: "BAT-IP13", category: "Battery", quantity: 2, minQuantity: 5, costPrice: 14, sellPrice: 34, compatible: "iPhone 13" } }),
  ]);

  // Repair tickets
  await prisma.repairTicket.create({
    data: {
      ticketNumber: "TKT-2026-0001",
      customerId: customers[0].id,
      technicianId: tech1.id,
      deviceBrand: "Apple",
      deviceModel: "iPhone 14",
      issueDescription: "Cracked screen, touch unresponsive",
      status: "IN_PROGRESS",
      priority: "HIGH",
      estimatedCost: 110,
      depositPaid: 30,
      estimatedReady: new Date(Date.now() + 24 * 60 * 60 * 1000),
      parts: { create: [{ partId: parts[0].id, quantity: 1, priceEach: 89 }] },
    },
  });

  await prisma.repairTicket.create({
    data: {
      ticketNumber: "TKT-2026-0002",
      customerId: customers[1].id,
      technicianId: tech2.id,
      deviceBrand: "Samsung",
      deviceModel: "Galaxy S23",
      issueDescription: "Battery drains within 2 hours",
      status: "WAITING_PARTS",
      priority: "NORMAL",
      estimatedCost: 55,
      estimatedReady: new Date(Date.now() + 48 * 60 * 60 * 1000),
    },
  });

  await prisma.repairTicket.create({
    data: {
      ticketNumber: "TKT-2026-0003",
      customerId: customers[2].id,
      deviceBrand: "Apple",
      deviceModel: "iPhone 13",
      issueDescription: "Not charging",
      status: "READY",
      priority: "NORMAL",
      estimatedCost: 45,
      actualCost: 40,
      parts: { create: [{ partId: parts[2].id, quantity: 1, priceEach: 24 }] },
    },
  });

  // Appointments
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(10, 0, 0, 0);

  await prisma.appointment.create({
    data: {
      customerId: customers[3].id,
      technicianId: tech1.id,
      deviceBrand: "Apple",
      deviceModel: "iPhone 12",
      issue: "Back glass cracked",
      scheduledAt: tomorrow,
      status: "CONFIRMED",
    },
  });

  const today10am = new Date();
  today10am.setHours(10, 0, 0, 0);

  await prisma.appointment.create({
    data: {
      customerId: customers[0].id,
      technicianId: tech2.id,
      deviceBrand: "Google",
      deviceModel: "Pixel 7",
      issue: "Camera not working",
      scheduledAt: today10am,
      status: "SCHEDULED",
    },
  });

  // Default admin worker
  const adminPassword = await bcrypt.hash("admin123", 10);
  await prisma.worker.upsert({
    where: { username: "admin" },
    update: {},
    create: {
      name: "Administrator",
      username: "admin",
      password: adminPassword,
      role: "ADMIN",
      active: true,
    },
  });

  // Demo technician workers
  await prisma.worker.upsert({
    where: { username: "marcus" },
    update: {},
    create: {
      name: "Marcus Rivera",
      username: "marcus",
      password: await bcrypt.hash("tech123", 10),
      phone: "5550101",
      role: "TECHNICIAN",
      active: true,
    },
  });

  console.log("✅ Tecbrio database seeded successfully.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
