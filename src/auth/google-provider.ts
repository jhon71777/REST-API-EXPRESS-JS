import { CodeChallengeMethod, OAuth2Client } from 'google-auth-library';
import { DomainError } from '../errors/domain.error';
import { isEmail } from '../validation/input';
import { GoogleOAuthConfig } from './google-config';
import { GoogleOAuthState } from './google-state';

export interface GoogleIdentity {
  subject: string;
  email: string;
  name: string;
  hostedDomain?: string;
}

export interface GoogleProvider {
  authorizationUrl(state: GoogleOAuthState, challenge: string): string;
  exchangeCode(code: string, request: GoogleOAuthState): Promise<GoogleIdentity>;
}

export class GoogleOidcProvider implements GoogleProvider {
  private readonly client: OAuth2Client;

  constructor(private readonly config: GoogleOAuthConfig) {
    this.client = new OAuth2Client(config.clientId, config.clientSecret, config.redirectUri.href);
  }

  public authorizationUrl(request: GoogleOAuthState, challenge: string): string {
    const url = new URL(this.client.generateAuthUrl({
      scope: ['openid', 'email', 'profile'],
      state: request.state,
      code_challenge_method: CodeChallengeMethod.S256,
      code_challenge: challenge,
      prompt: 'select_account',
      hd: this.config.testEmails.size ? undefined : this.config.workspaceDomain
    }));
    url.searchParams.set('nonce', request.nonce);
    return url.href;
  }

  public async exchangeCode(code: string, request: GoogleOAuthState): Promise<GoogleIdentity> {
    const denial = new DomainError('UNAUTHORIZED', 'Google no pudo verificar esta sesión.');
    try {
      const { tokens } = await this.client.getToken({ code, codeVerifier: request.codeVerifier });
      if (!tokens.id_token) throw denial;

      const ticket = await this.client.verifyIdToken({
        idToken: tokens.id_token,
        audience: this.config.clientId
      });
      const user = ticket.getPayload();
      if (!user || user.nonce !== request.nonce || user.email_verified !== true || !isEmail(user.email) || !user.sub) {
        throw denial;
      }

      const email = user.email.trim().toLowerCase();
      return { subject: user.sub, email, name: (user.name?.trim() || email).slice(0, 150), hostedDomain: user.hd };
    } catch {
      throw denial;
    }
  }
}
