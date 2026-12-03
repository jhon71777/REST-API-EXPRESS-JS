import bcrypt from 'bcryptjs';
import { Request, Response } from 'express';
import { prisma } from '../db/prisma';
import { DomainError } from '../errors/domain.error';
import { readBody, readChoice, readText, readUuid } from '../validation/catalog';
import { isEmail, isPassword } from '../validation/input';

const publicFields = { id: true, nombre: true, email: true, rol: true, activo: true } as const;
const profileRoles = ['ADMIN', 'GUARDA', 'INSTRUCTOR', 'ESTUDIANTE'] as const;
const displayRoles: Record<string, string> = {
  ADMIN: 'administrador', GUARDA: 'guarda', INSTRUCTOR: 'docente', ESTUDIANTE: 'estudiante'
};

const publicUser = <T extends { rol: string }>(user: T) => ({ ...user, rol: displayRoles[user.rol] });

const readRole = (value: unknown): string => {
  const aliases = { administrador: 'ADMIN', docente: 'INSTRUCTOR' } as const;
  const alias = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return readChoice(aliases[alias as keyof typeof aliases] ?? value, 'rol', profileRoles);
};

const hashPassword = (password: unknown): Promise<string> => {
  if (!isPassword(password)) {
    throw new DomainError('VALIDATION_ERROR', 'La contraseña debe tener entre 1 y 72 bytes.');
  }
  return bcrypt.hash(password, 12);
};

export class UserController {
  public static async getUsers(req: Request, res: Response): Promise<void> {
    const { activo } = req.query;
    if (activo !== undefined && activo !== 'true' && activo !== 'false') {
      throw new DomainError('VALIDATION_ERROR', 'El filtro activo debe ser true o false.');
    }
    const users = await prisma.user.findMany({
      where: { activo: activo === undefined ? undefined : activo === 'true' },
      select: publicFields,
      orderBy: { nombre: 'asc' }
    });
    res.status(200).json(users.map(publicUser));
  }

  public static async createUser(req: Request, res: Response): Promise<void> {
    const { nombre, email, password, rol } = readBody(req.body, ['nombre', 'email', 'password', 'rol']);
    if (!isEmail(email)) throw new DomainError('VALIDATION_ERROR', 'Envía un correo válido.');
    const user = await prisma.user.create({
      data: {
        nombre: readText(nombre, 'nombre', 150),
        email: email.trim().toLowerCase(),
        rol: readRole(rol),
        passwordHash: await hashPassword(password)
      },
      select: publicFields
    });
    res.status(201).json(publicUser(user));
  }

  public static async getUserById(req: Request<{ id: string }>, res: Response): Promise<void> {
    const user = await prisma.user.findFirst({
      where: { id: readUuid(req.params.id), activo: true },
      select: publicFields
    });
    if (!user) throw new DomainError('NOT_FOUND', 'Usuario no encontrado.');
    res.status(200).json(publicUser(user));
  }

  public static async updateUser(req: Request<{ id: string }>, res: Response): Promise<void> {
    const id = readUuid(req.params.id);
    const { rol, activo, password } = readBody(req.body, ['rol', 'activo', 'password']);
    if (activo !== undefined && typeof activo !== 'boolean') {
      throw new DomainError('VALIDATION_ERROR', 'activo debe ser true o false.');
    }
    const user = await prisma.user.update({
      where: { id },
      data: {
        rol: rol === undefined ? undefined : readRole(rol),
        activo,
        passwordHash: password === undefined ? undefined : await hashPassword(password)
      },
      select: publicFields
    });
    res.status(200).json(publicUser(user));
  }

  public static async deleteUser(req: Request<{ id: string }>, res: Response): Promise<void> {
    await prisma.user.update({
      where: { id: readUuid(req.params.id), activo: true },
      data: { activo: false },
      select: { id: true }
    });
    res.status(200).json({ success: true, message: 'Usuario desactivado' });
  }
}
