import { CookieOptions, Router } from 'express';
import { GoogleOAuthConfig } from '../auth/google-config';
import { GoogleProvider } from '../auth/google-provider';
import { createGoogleState, googleStateLifetimeSeconds, verifyGoogleState } from '../auth/google-state';
import { DomainError } from '../errors/domain.error';
import { GoogleAuthService } from '../services/google-auth.service';

const cookieName = 'controllabs_google_state';

const readStateCookie = (header: string | undefined): string | undefined =>
  header?.split(';').map(part => part.trim())
    .find(part => part.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1);

export const createGoogleAuthRouter = (
  config: GoogleOAuthConfig | null,
  provider?: GoogleProvider,
  service?: GoogleAuthService
): Router => {
  const router = Router();

  router.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store').set('Referrer-Policy', 'no-referrer');
    next();
  });

  if (!config || !provider || !service) {
    router.get(['/', '/callback'], () => {
      throw new DomainError('SERVICE_UNAVAILABLE', 'El inicio de sesión con Google aún no está configurado.');
    });
    return router;
  }

  const cookieOptions: CookieOptions = {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.redirectUri.protocol === 'https:',
    path: config.redirectUri.pathname
  };

  router.get('/', (_req, res) => {
    const { request, codeChallenge, cookie } = createGoogleState();
    res.cookie(cookieName, cookie, { ...cookieOptions, maxAge: googleStateLifetimeSeconds * 1000 });
    res.redirect(provider.authorizationUrl(request, codeChallenge));
  });

  router.get('/callback', async (req, res) => {
    const request = verifyGoogleState(readStateCookie(req.get('cookie')), req.query.state);
    res.clearCookie(cookieName, cookieOptions);
    if (req.query.error || typeof req.query.code !== 'string' || !req.query.code) {
      throw new DomainError('UNAUTHORIZED', 'El inicio de sesión con Google se canceló o no se completó.');
    }
    const identity = await provider.exchangeCode(req.query.code, request);
    const session = await service.login(identity);
    res.status(200).json({ success: true, data: session });
  });

  return router;
};
