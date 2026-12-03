import { NextFunction, Request, Response } from 'express';
import { JsonWebTokenError } from 'jsonwebtoken';
import { userRepository } from '../auth-container';
import { AuthenticatedUser } from '../auth/authenticated-user';
import { verifyAccessToken } from '../auth/jwt';
import { UserRole } from '../auth/roles';
import { DomainError } from '../errors/domain.error';

const unauthorized = () => new DomainError('UNAUTHORIZED', 'Debes iniciar sesión con un token válido.');

export const authenticatedUser = (req: Request): AuthenticatedUser => {
  if (!req.user) throw unauthorized();
  return req.user;
};

export const authenticate = async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
  const token = /^Bearer ([^\s,]+)$/i.exec(req.get('authorization') ?? '')?.[1];
  if (!token) throw unauthorized();

  let claims: AuthenticatedUser | null;
  try {
    claims = verifyAccessToken(token);
  } catch (error) {
    if (error instanceof JsonWebTokenError) throw unauthorized();
    throw error;
  }
  if (!claims) throw unauthorized();

  const user = await userRepository.findActiveIdentity(claims.id);
  if (!user || user.rol !== claims.rol || user.email !== claims.email) throw unauthorized();

  req.user = user;
  next();
};

export const authorize = (...roles: UserRole[]) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    if (!roles.includes(authenticatedUser(req).rol)) {
      throw new DomainError('FORBIDDEN', 'Tu rol no tiene permiso para esta acción.');
    }
    next();
  };
