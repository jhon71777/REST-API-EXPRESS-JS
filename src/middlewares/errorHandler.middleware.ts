import { Prisma } from '@prisma/client';
import { Request, Response, NextFunction } from 'express';
import { DomainError } from '../errors/domain.error';

const domainErrorStatus: Record<DomainError['code'], number> = {
  VALIDATION_ERROR: 400,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  SERVICE_UNAVAILABLE: 503
};

export const globalErrorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      res.status(409).json({ success: false, code: 'CONFLICT', error: 'Ya existe un registro con esos datos únicos.' });
      return;
    }
    if (err.code === 'P2003' || err.code === 'P2025') {
      res.status(404).json({ success: false, code: 'NOT_FOUND', error: 'El registro solicitado o relacionado no existe.' });
      return;
    }
  }

  if (err instanceof DomainError) {
    if (err.code === 'UNAUTHORIZED') res.set('WWW-Authenticate', 'Bearer');
    res.status(domainErrorStatus[err.code]).json({
      success: false,
      code: err.code,
      error: err.message
    });
    return;
  }

  if (
    typeof err === 'object' &&
    err !== null &&
    'type' in err &&
    err.type === 'entity.parse.failed'
  ) {
    res.status(400).json({
      success: false,
      error: 'El cuerpo JSON está malformado.'
    });
    return;
  }

  console.error('Error de ControlLabs:', err instanceof Error ? err.name : 'Error desconocido');
  res.status(500).json({
    status: 'error',
    message: 'Error interno del servidor en ControlLabs',
    timestamp: new Date().toISOString()
  });
};
