import { AuthenticatedUser } from '../auth/authenticated-user';
import { GoogleIdentity } from '../auth/google-provider';

export interface AuthUser extends AuthenticatedUser {
  activo: boolean;
  passwordHash: string | null;
}

export interface UserRepository {
  findByEmail(email: string): Promise<AuthUser | null>;
  findActiveIdentity(id: string): Promise<AuthenticatedUser | null>;
}

export interface GoogleUserRepository {
  findOrLinkGoogleUser(identity: GoogleIdentity): Promise<AuthenticatedUser | null>;
}
