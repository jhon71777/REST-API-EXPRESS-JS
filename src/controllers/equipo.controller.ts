import { Equipment } from '@prisma/client';
import { Request, Response } from 'express';
import { prisma } from '../db/prisma';
import { readBody, readChoice, readText, readUuid } from '../validation/catalog';

const assetTypes = ['COMPUTADOR', 'MOUSE', 'TECLADO', 'CARGADOR', 'TELEVISOR', 'CONTROL_TV', 'OTRO'] as const;
const assetStates = ['OPERATIVO', 'MANTENIMIENTO', 'FUERA_DE_SERVICIO'] as const;
const assetFields = ['nombre', 'serial', 'ambienteId', 'placaSena', 'codigoActivo', 'tipo', 'roomId', 'estado'];

const readState = (state: unknown): string => {
  const value = typeof state === 'string' ? state.trim().toLowerCase() : '';
  return readChoice(value === 'dañado' ? 'FUERA_DE_SERVICIO' : state, 'estado', assetStates);
};

const toEquipo = (equipment: Equipment) => ({
  id: equipment.id,
  nombre: equipment.nombre ?? equipment.tipo,
  serial: equipment.placaSena,
  placaSena: equipment.placaSena,
  codigoActivo: equipment.codigoActivo,
  tipo: equipment.tipo,
  ambienteId: equipment.roomId,
  estado: equipment.estado === 'FUERA_DE_SERVICIO' ? 'dañado' : equipment.estado.toLowerCase()
});

export class EquipoController {
  public static async getEquipos(req: Request, res: Response): Promise<void> {
    const filter = req.query.ambienteId ?? req.query.roomId;
    const assets = await prisma.equipment.findMany({
      where: { roomId: filter === undefined ? undefined : readUuid(filter, 'ambienteId') },
      orderBy: { placaSena: 'asc' }
    });
    res.status(200).json(assets.map(toEquipo));
  }

  public static async createEquipo(req: Request, res: Response): Promise<void> {
    const { nombre, serial, ambienteId, placaSena = serial, codigoActivo = serial, tipo, roomId = ambienteId, estado } =
      readBody(req.body, assetFields);
    if (tipo === undefined) readText(nombre, 'nombre', 100);
    const asset = await prisma.equipment.create({
      data: {
        nombre: nombre === undefined ? undefined : readText(nombre, 'nombre', 100),
        placaSena: readText(placaSena, 'placaSena', 50),
        codigoActivo: readText(codigoActivo, 'codigoActivo', 100),
        tipo: tipo === undefined ? 'OTRO' : readChoice(tipo, 'tipo', assetTypes),
        roomId: readUuid(roomId, 'ambienteId'),
        estado: estado === undefined ? undefined : readState(estado)
      }
    });
    res.status(201).json(toEquipo(asset));
  }

  public static async updateEquipo(req: Request<{ id: string }>, res: Response): Promise<void> {
    const { estado, ambienteId, roomId = ambienteId } = readBody(req.body, ['estado', 'ambienteId', 'roomId']);
    const asset = await prisma.equipment.update({
      where: { id: readUuid(req.params.id) },
      data: {
        estado: estado === undefined ? undefined : readState(estado),
        roomId: roomId === undefined ? undefined : readUuid(roomId, 'ambienteId')
      }
    });
    res.status(200).json(toEquipo(asset));
  }
}
