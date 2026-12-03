import { Room } from '@prisma/client';
import { Request, Response } from 'express';
import { prisma } from '../db/prisma';
import { readBody, readCapacity, readChoice, readText, readUuid } from '../validation/catalog';

const roomStates = ['OPERATIVO', 'MANTENIMIENTO', 'INACTIVO'] as const;
const roomFields = ['nombre', 'ubicacion', 'bloque', 'capacidad', 'capacidadPcs', 'estado'];

const toAmbiente = ({ id, nombre, bloque, capacidadPcs, estado }: Room) => ({
  id, nombre, ubicacion: bloque, capacidad: capacidadPcs, estado: estado.toLowerCase()
});

export class AmbienteController {
  public static async getAmbientes(_req: Request, res: Response): Promise<void> {
    const rooms = await prisma.room.findMany({ orderBy: { nombre: 'asc' } });
    res.status(200).json(rooms.map(toAmbiente));
  }

  public static async createAmbiente(req: Request, res: Response): Promise<void> {
    const { nombre, ubicacion, bloque = ubicacion, capacidad, capacidadPcs = capacidad, estado } =
      readBody(req.body, roomFields);
    const room = await prisma.room.create({
      data: {
        nombre: readText(nombre, 'nombre', 100),
        bloque: readText(bloque, 'ubicacion', 50),
        capacidadPcs: readCapacity(capacidadPcs),
        estado: estado === undefined ? undefined : readChoice(estado, 'estado', roomStates)
      }
    });
    res.status(201).json(toAmbiente(room));
  }

  public static async updateAmbiente(req: Request<{ id: string }>, res: Response): Promise<void> {
    const { nombre, ubicacion, bloque = ubicacion, capacidad, capacidadPcs = capacidad, estado } =
      readBody(req.body, roomFields);
    const room = await prisma.room.update({
      where: { id: readUuid(req.params.id) },
      data: {
        nombre: nombre === undefined ? undefined : readText(nombre, 'nombre', 100),
        bloque: bloque === undefined ? undefined : readText(bloque, 'ubicacion', 50),
        capacidadPcs: capacidadPcs === undefined ? undefined : readCapacity(capacidadPcs),
        estado: estado === undefined ? undefined : readChoice(estado, 'estado', roomStates)
      }
    });
    res.status(200).json(toAmbiente(room));
  }
}
