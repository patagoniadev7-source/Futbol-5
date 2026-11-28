import bcrypt from 'bcryptjs';

const COSTO = 12;
export const MIN_LARGO_CONTRASENA = 10;

export function hashContrasena(contrasena: string): Promise<string> {
  return bcrypt.hash(contrasena, COSTO);
}

export function verificarContrasena(contrasena: string, hash: string): Promise<boolean> {
  return bcrypt.compare(contrasena, hash);
}

/** Hash válido para comparar cuando el usuario no existe, y no revelar por tiempo de respuesta si existe. */
export const HASH_SENUELO = bcrypt.hashSync('senuelo-no-usar', COSTO);
