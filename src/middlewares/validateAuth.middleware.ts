import { NextFunction, Request, Response } from 'express';
import { DomainError } from '../errors/domain.error';
import { isEmail, isPassword, isRecord } from '../validation/input';

export const validateLoginPayload = (req: Request, _res: Response, next: NextFunction): void => {
  const payload: unknown = req.body;
  if (!isRecord(payload) ||
      !Object.keys(payload).every((key) => key === 'email' || key === 'password') ||
      !isEmail(payload.email) || !isPassword(payload.password)) {
    throw new DomainError('VALIDATION_ERROR', 'Envía un correo válido y una contraseña de hasta 72 bytes.');
  }
  next();
};
