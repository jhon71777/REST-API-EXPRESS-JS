import { isEmail } from '../validation/input';

export interface GoogleOAuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: URL;
  workspaceDomain?: string;
  testEmails: ReadonlySet<string>;
}

export const googleCallbackPath = '/api/v1/auth/google/callback';

export const readGoogleOAuthConfig = (env: NodeJS.ProcessEnv = process.env): GoogleOAuthConfig | null => {
  const clientId = env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId && !clientSecret) return null;
  if (!clientId || !clientSecret || !env.GOOGLE_REDIRECT_URI) {
    throw new Error('Configura GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET y GOOGLE_REDIRECT_URI.');
  }

  const redirectUri = new URL(env.GOOGLE_REDIRECT_URI);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(redirectUri.hostname);
  if ((redirectUri.protocol !== 'https:' && !(local && redirectUri.protocol === 'http:')) ||
      redirectUri.pathname !== googleCallbackPath || redirectUri.search || redirectUri.hash ||
      redirectUri.username || redirectUri.password) {
    throw new Error('GOOGLE_REDIRECT_URI debe apuntar al callback de ControlLabs mediante HTTPS o al servidor local.');
  }

  const workspaceDomain = env.GOOGLE_WORKSPACE_DOMAIN?.trim().toLowerCase() || undefined;
  if (workspaceDomain && !/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(workspaceDomain)) {
    throw new Error('GOOGLE_WORKSPACE_DOMAIN debe contener un dominio de Google Workspace.');
  }
  const testEmails = new Set((env.GOOGLE_TEST_EMAILS ?? '').split(',').map(email => email.trim().toLowerCase()).filter(Boolean));
  if (testEmails.size && (!local || [...testEmails].some(email => !isEmail(email) || !email.endsWith('@gmail.com')))) {
    throw new Error('GOOGLE_TEST_EMAILS admite cuentas Gmail explícitas para una demostración local.');
  }
  if (!workspaceDomain && !testEmails.size) {
    throw new Error('Configura GOOGLE_WORKSPACE_DOMAIN o GOOGLE_TEST_EMAILS para habilitar el inicio de sesión.');
  }
  return { clientId, clientSecret, redirectUri, workspaceDomain, testEmails };
};
