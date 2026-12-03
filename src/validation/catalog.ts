import { DomainError } from '../errors/domain.error';
import { isBigIntId, isRecord, isUuid } from './input';

export const readBody = (value: unknown, fields: string[]): Record<string, unknown> => {
  if (!isRecord(value) || Object.keys(value).length === 0 ||
      !Object.keys(value).every((key) => fields.includes(key))) {
    throw new DomainError('VALIDATION_ERROR', `Envía al menos uno de los campos permitidos: ${fields.join(', ')}.`);
  }
  return value;
};

export const readUuid = (value: unknown, label = 'id'): string => {
  if (!isUuid(value)) throw new DomainError('VALIDATION_ERROR', `${label} debe ser un UUID válido.`);
  return value.toLowerCase();
};

export const readBigIntId = (value: unknown): bigint => {
  if (!isBigIntId(value)) throw new DomainError('VALIDATION_ERROR', 'id debe ser un entero positivo válido.');
  return BigInt(value);
};

export const readText = (value: unknown, label: string, limit: number): string => {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > limit) {
    throw new DomainError('VALIDATION_ERROR', `${label} debe tener entre 1 y ${limit} caracteres.`);
  }
  return value.trim();
};

export const readCapacity = (value: unknown): number => {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 2147483647) {
    throw new DomainError('VALIDATION_ERROR', 'La capacidad debe ser un número entero no negativo.');
  }
  return value;
};

export const readChoice = <T extends string>(value: unknown, label: string, choices: readonly T[]): T => {
  const normalized = typeof value === 'string'
    ? value.trim().normalize('NFD').replace(/\p{Diacritic}/gu, '').toUpperCase().replace(/ +/g, '_')
    : undefined;
  const choice = choices.find((option) => option === normalized);
  if (!choice) throw new DomainError('VALIDATION_ERROR', `${label} debe ser uno de: ${choices.join(', ')}.`);
  return choice;
};
