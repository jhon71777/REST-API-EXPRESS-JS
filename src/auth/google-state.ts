import { createHash, randomBytes } from 'node:crypto';
import jwt, { JsonWebTokenError } from 'jsonwebtoken';
import { DomainError } from '../errors/domain.error';
import { getJwtSecret } from './jwt';

const audience = 'controllabs-google-oauth-state';
const issuer = 'controllabs-api';
export const googleStateLifetimeSeconds = 300;

export interface GoogleOAuthState {
  state: string;
  nonce: string;
  codeVerifier: string;
}

export const createGoogleState = () => {
  const random = () => randomBytes(32).toString('base64url');
  const request: GoogleOAuthState = { state: random(), nonce: random(), codeVerifier: random() };
  const cookie = jwt.sign(request, getJwtSecret(), {
    algorithm: 'HS256', issuer, audience, expiresIn: googleStateLifetimeSeconds
  });
  const codeChallenge = createHash('sha256').update(request.codeVerifier).digest('base64url');
  return { request, codeChallenge, cookie };
};

export const verifyGoogleState = (cookie: string | undefined, state: unknown): GoogleOAuthState => {
  const invalid = new DomainError('UNAUTHORIZED', 'La solicitud de Google caducó o no coincide. Vuelve a iniciarla.');
  if (!cookie || typeof state !== 'string') throw invalid;

  try {
    const claims = jwt.verify(cookie, getJwtSecret(), { algorithms: ['HS256'], issuer, audience });
    if (typeof claims === 'string' || claims.state !== state ||
        typeof claims.nonce !== 'string' || typeof claims.codeVerifier !== 'string') {
      throw invalid;
    }
    return { state, nonce: claims.nonce, codeVerifier: claims.codeVerifier };
  } catch (error) {
    if (error instanceof JsonWebTokenError) throw invalid;
    throw error;
  }
};
