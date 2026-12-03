import { readFileSync } from 'node:fs';
import bcrypt from 'bcryptjs';
import { prisma } from '../src/db/prisma';
import { isEmail, isPassword } from '../src/validation/input';

const main = async (): Promise<void> => {
  const email = process.argv[2];
  if (!isEmail(email) || process.stdin.isTTY) {
    throw new Error('Indica el correo como argumento y envía la contraseña por la entrada estándar.');
  }

  const password = readFileSync(0, 'utf8').replace(/\r?\n$/, '');
  if (!isPassword(password)) throw new Error('La contraseña debe tener entre 1 y 72 bytes.');

  const result = await prisma.user.updateMany({
    where: { email: email.trim().toLowerCase() },
    data: { passwordHash: await bcrypt.hash(password, 12) }
  });
  if (result.count !== 1) throw new Error('No se encontró una cuenta con ese correo.');

  console.log('Contraseña actualizada.');
};

void main().catch((error: unknown) => {
  console.error(error instanceof Error && error.constructor === Error ? error.message : 'No se pudo actualizar la contraseña.');
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
