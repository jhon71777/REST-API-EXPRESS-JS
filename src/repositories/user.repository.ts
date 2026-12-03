import { AuthenticatedUser } from '../auth/authenticated-user';

export interface AuthUser extends AuthenticatedUser {
  activo: boolean;
  passwordHash: string | null;
}

export interface UserRepository {
  findByEmail(email: string): Promise<AuthUser | null>;
  findActiveIdentity(id: string): Promise<AuthenticatedUser | null>;
}
