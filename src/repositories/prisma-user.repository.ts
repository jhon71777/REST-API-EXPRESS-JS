import { PrismaClient } from '@prisma/client';
import { AuthenticatedUser } from '../auth/authenticated-user';
import { isUserRole } from '../auth/roles';
import { AuthUser, UserRepository } from './user.repository';

const identityFields = { id: true, email: true, rol: true } as const;

export class PrismaUserRepository implements UserRepository {
  constructor(private readonly database: PrismaClient) {}

  public async findByEmail(email: string): Promise<AuthUser | null> {
    const user = await this.database.user.findUnique({
      where: { email },
      select: { ...identityFields, activo: true, passwordHash: true }
    });
    return user && isUserRole(user.rol) ? { ...user, rol: user.rol } : null;
  }

  public async findActiveIdentity(id: string): Promise<AuthenticatedUser | null> {
    const user = await this.database.user.findFirst({
      where: { id, activo: true },
      select: identityFields
    });
    return user && isUserRole(user.rol) ? { ...user, rol: user.rol } : null;
  }
}
