import bcrypt from 'bcryptjs';
import { createAuthSession } from '../auth/jwt';
import { DomainError } from '../errors/domain.error';
import { UserRepository } from '../repositories/user.repository';

export class AuthService {
  constructor(private readonly userRepository: UserRepository) {}

  public async login(email: string, password: string) {
    const user = await this.userRepository.findByEmail(email.trim().toLowerCase());
    if (!user?.activo || !user.passwordHash || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new DomainError('UNAUTHORIZED', 'Correo o contraseña incorrectos.');
    }

    return createAuthSession({ id: user.id, email: user.email, rol: user.rol });
  }
}
