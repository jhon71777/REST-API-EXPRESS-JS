import { NextFunction, Request, Response } from 'express';
import { DomainError } from '../errors/domain.error';
import { LoanSearch } from '../repositories/loan.repository';
import { isBigIntId, isRecord, isUuid } from '../validation/input';

const bodyFields = new Set(['roomId', 'instructorId', 'numeroPc']);

export const validateLoanPayload = (req: Request, _res: Response, next: NextFunction): void => {
  const body: unknown = req.body;
  if (!isRecord(body) || !Object.keys(body).every((key) => bodyFields.has(key)) ||
      !isUuid(body.roomId) || !isUuid(body.instructorId) || !Number.isInteger(body.numeroPc)) {
    throw new DomainError('VALIDATION_ERROR', 'Envía los UUID de roomId e instructorId y numeroPc como entero.');
  }
  next();
};

export const validateLoanIdParameter = (req: Request<{ id: string }>, _res: Response, next: NextFunction): void => {
  if (!isBigIntId(req.params.id)) {
    throw new DomainError('VALIDATION_ERROR', 'El identificador del préstamo debe ser un entero positivo válido.');
  }
  next();
};

const readDate = (value: unknown, name: string): Date | undefined => {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || !/^[1-9][0-9]{3}-[0-9]{2}-[0-9]{2}$/.test(value)) {
    throw new DomainError('VALIDATION_ERROR', `${name} debe tener formato YYYY-MM-DD.`);
  }
  const date = new Date(`${value}T00:00:00Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new DomainError('VALIDATION_ERROR', `${name} debe ser una fecha válida.`);
  }
  return date;
};

export const parseLoanSearch = (query: Request['query']): LoanSearch => {
  const { roomId, room } = query;
  if (roomId !== undefined && !isUuid(roomId)) {
    throw new DomainError('VALIDATION_ERROR', 'El filtro roomId debe ser un UUID válido.');
  }
  if (room !== undefined && (typeof room !== 'string' || !room.trim() || room.length > 100 || roomId)) {
    throw new DomainError('VALIDATION_ERROR', 'El filtro room debe ser un nombre o número de sala y se usa sin roomId.');
  }

  const startDate = readDate(query.startDate, 'startDate');
  const endDate = readDate(query.endDate, 'endDate');
  if (startDate && endDate && startDate > endDate) {
    throw new DomainError('VALIDATION_ERROR', 'startDate debe ser anterior o igual a endDate.');
  }
  if (endDate) endDate.setUTCDate(endDate.getUTCDate() + 1);
  const roomName = room?.trim();
  return {
    roomId: roomId?.toLowerCase(),
    roomName: roomName && /^[0-9]+$/.test(roomName) ? `Sala ${roomName}` : roomName,
    startDate,
    endDateExclusive: endDate
  };
};
