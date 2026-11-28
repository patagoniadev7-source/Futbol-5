import { createHash, randomBytes, randomInt } from 'node:crypto';

export function tokenAleatorio(): string {
  return randomBytes(32).toString('base64url');
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/** Fuente criptográfica en [0, 1) para los códigos de reserva. */
export function azarSeguro(): number {
  return randomInt(0, 2 ** 32) / 2 ** 32;
}
