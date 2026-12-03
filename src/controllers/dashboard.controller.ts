import { Request, Response } from 'express';
import { prisma } from '../db/prisma';

export class DashboardController {
  public static async getResumen(_req: Request, res: Response): Promise<void> {
    const startOfDay = new Date();
    startOfDay.setUTCHours(0, 0, 0, 0);
    const endOfDay = new Date(startOfDay);
    endOfDay.setUTCDate(endOfDay.getUTCDate() + 1);

    const [usuarios, ambientesActivos, equiposOperativos, novedadesCriticas, prestamosHoy, prestamosPendientes] =
      await prisma.$transaction([
        prisma.user.count({ where: { activo: true } }),
        prisma.room.count({ where: { estado: 'OPERATIVO' } }),
        prisma.equipment.count({ where: { estado: 'OPERATIVO' } }),
        prisma.incident.count({ where: { prioridad: 'CRITICA', estado: { not: 'RESUELTA' } } }),
        prisma.loan.count({ where: { createdAt: { gte: startOfDay, lt: endOfDay } } }),
        prisma.loan.count({ where: { estado: 'PENDIENTE_APROBACION' } })
      ], { isolationLevel: 'RepeatableRead' });

    res.status(200).json({
      usuarios, ambientesActivos, equiposOperativos, novedadesCriticas, prestamosHoy, prestamosPendientes
    });
  }
}
