import { Incident } from '@prisma/client';
import { Request, Response } from 'express';
import { prisma } from '../db/prisma';
import { DomainError } from '../errors/domain.error';
import { authenticatedUser } from '../middlewares/auth.middleware';
import { readBigIntId, readBody, readChoice, readText, readUuid } from '../validation/catalog';

const priorities = ['BAJA', 'MEDIA', 'ALTA', 'CRITICA'] as const;
const incidentStates = ['PENDIENTE', 'EN_PROCESO', 'RESUELTA'] as const;

const toNovedad = (incident: Incident) => ({
  id: incident.id.toString(),
  descripcion: incident.descripcion,
  prioridad: incident.prioridad.toLowerCase(),
  estado: incident.estado === 'RESUELTA' ? 'resuelto' : incident.estado.toLowerCase().replace('_', ' '),
  equipoId: incident.equipmentId ?? undefined,
  ambienteId: incident.roomId ?? undefined,
  reportadoPor: incident.reportedBy,
  fecha: incident.createdAt.toISOString()
});

export class NovedadController {
  public static async createNovedad(req: Request, res: Response): Promise<void> {
    const { descripcion, prioridad, equipoId, ambienteId } =
      readBody(req.body, ['descripcion', 'prioridad', 'equipoId', 'ambienteId']);
    const equipmentId = equipoId === undefined ? undefined : readUuid(equipoId, 'equipoId');
    const roomId = ambienteId === undefined ? undefined : readUuid(ambienteId, 'ambienteId');
    const reporter = authenticatedUser(req);
    if (!equipmentId && !roomId) {
      throw new DomainError('VALIDATION_ERROR', 'Indica equipoId o ambienteId.');
    }
    if (equipmentId && roomId) {
      const asset = await prisma.equipment.findUnique({ where: { id: equipmentId }, select: { roomId: true } });
      if (!asset) throw new DomainError('NOT_FOUND', 'Equipo no encontrado.');
      if (asset.roomId !== roomId) {
        throw new DomainError('VALIDATION_ERROR', 'El equipo indicado pertenece a otro ambiente.');
      }
    }

    const incident = await prisma.incident.create({
      data: {
        descripcion: readText(descripcion, 'descripcion', 4000),
        prioridad: readChoice(prioridad, 'prioridad', priorities),
        reportedBy: reporter.id,
        equipmentId,
        roomId
      }
    });
    res.status(201).json(toNovedad(incident));
  }

  public static async getNovedades(_req: Request, res: Response): Promise<void> {
    const incidents = await prisma.incident.findMany({ orderBy: { id: 'desc' } });
    res.status(200).json(incidents.map(toNovedad));
  }

  public static async updateEstadoNovedad(req: Request<{ id: string }>, res: Response): Promise<void> {
    const { estado } = readBody(req.body, ['estado']);
    const state = typeof estado === 'string' && estado.trim().toLowerCase() === 'resuelto' ? 'RESUELTA' : estado;
    const incident = await prisma.incident.update({
      where: { id: readBigIntId(req.params.id) },
      data: { estado: readChoice(state, 'estado', incidentStates) }
    });
    res.status(200).json(toNovedad(incident));
  }
}
