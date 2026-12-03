import { readGoogleOAuthConfig } from './auth/google-config';
import { GoogleOidcProvider } from './auth/google-provider';
import { prisma } from './db/prisma';
import { PrismaUserRepository } from './repositories/prisma-user.repository';
import { AuthService } from './services/auth.service';
import { GoogleAuthService } from './services/google-auth.service';

export const userRepository = new PrismaUserRepository(prisma);
export const authService = new AuthService(userRepository);

export const googleOAuthConfig = readGoogleOAuthConfig();
export const googleProvider = googleOAuthConfig ? new GoogleOidcProvider(googleOAuthConfig) : undefined;
export const googleAuthService = googleOAuthConfig ? new GoogleAuthService(userRepository, googleOAuthConfig) : undefined;
