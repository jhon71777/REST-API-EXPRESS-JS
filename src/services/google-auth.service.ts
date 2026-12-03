import { GoogleOAuthConfig } from '../auth/google-config';
import { GoogleIdentity } from '../auth/google-provider';
import { createAuthSession } from '../auth/jwt';
import { DomainError } from '../errors/domain.error';
import { GoogleUserRepository } from '../repositories/user.repository';

export class GoogleAuthService {
  constructor(
    private readonly repository: GoogleUserRepository,
    private readonly policy: Pick<GoogleOAuthConfig, 'workspaceDomain' | 'testEmails'>
  ) {}

  public async login(identity: GoogleIdentity) {
    const trustedWorkspace = Boolean(this.policy.workspaceDomain) && identity.hostedDomain === this.policy.workspaceDomain;
    const trustedTestEmail = identity.email.endsWith('@gmail.com') && this.policy.testEmails.has(identity.email);
    const accessDenied = new DomainError('FORBIDDEN', 'La cuenta de Google no tiene acceso a ControlLabs.');
    if (!trustedWorkspace && !trustedTestEmail) throw accessDenied;

    const user = await this.repository.findOrLinkGoogleUser(identity);
    if (!user) throw accessDenied;

    return createAuthSession(user);
  }
}
