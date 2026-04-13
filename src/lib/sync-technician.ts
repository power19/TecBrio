import { prisma } from "@/lib/prisma";

// Roles that are eligible to be assigned repairs
const TECHNICIAN_ROLES = ["TECHNICIAN", "ADMIN"];

/**
 * Ensures a Worker has a linked Technician record when their role allows assignments.
 * Creates one if missing, updates name/phone/active if it exists.
 * Deactivates the Technician record if the role is no longer eligible.
 */
export async function syncTechnicianForWorker(workerId: number): Promise<void> {
  const worker = await prisma.worker.findUnique({ where: { id: workerId } });
  if (!worker) return;

  const isTechRole = TECHNICIAN_ROLES.includes(worker.role);

  if (isTechRole) {
    await prisma.technician.upsert({
      where: { workerId },
      create: {
        workerId,
        name: worker.name,
        phone: worker.phone ?? null,
        active: worker.active,
      },
      update: {
        name: worker.name,
        phone: worker.phone ?? null,
        active: worker.active,
      },
    });
  } else {
    // Deactivate the linked technician if role changed away from eligible
    const existing = await prisma.technician.findUnique({ where: { workerId } });
    if (existing) {
      await prisma.technician.update({ where: { workerId }, data: { active: false } });
    }
  }
}
