import { PrismaClient } from '@prisma/client';
import { AuthenticatedUser } from '../auth/authenticated-user';
import { GoogleIdentity } from '../auth/google-provider';
import { isUserRole } from '../auth/roles';
import { AuthUser, GoogleUserRepository, UserRepository } from './user.repository';

const identityFields = { id: true, email: true, rol: true } as const;

export class PrismaUserRepository implements UserRepository, GoogleUserRepository {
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

  public async findOrLinkGoogleUser({ email, name, subject }: GoogleIdentity): Promise<AuthenticatedUser | null> {
    const linkedUser = await this.database.user.findUnique({
      where: { googleSubject: subject },
      select: { ...identityFields, activo: true }
    });
    if (linkedUser) {
      return linkedUser.email === email && linkedUser.activo && isUserRole(linkedUser.rol)
        ? { id: linkedUser.id, email, rol: linkedUser.rol }
        : null;
    }

    const user = await this.database.user.findUnique({
      where: { email },
      select: { ...identityFields, activo: true, googleSubject: true }
    }) ?? await this.database.user.upsert({
      where: { email },
      create: { email, nombre: name, rol: 'INSTRUCTOR' },
      update: { email },
      select: { ...identityFields, activo: true, googleSubject: true }
    });
    if (!user.activo || !isUserRole(user.rol) || (user.googleSubject && user.googleSubject !== subject)) return null;

    const linked = await this.database.user.updateMany({
      where: { id: user.id, activo: true, rol: user.rol, OR: [{ googleSubject: null }, { googleSubject: subject }] },
      data: { googleSubject: subject }
    });
    return linked.count === 1 ? { id: user.id, email: user.email, rol: user.rol } : null;
  }
}
