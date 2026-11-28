/** Deja solo los dígitos. */
export function normalizarTelefono(t: string): string {
  return t.replace(/\D/g, '');
}

export const MIN_DIGITOS_TELEFONO = 8;

export function esTelefonoValido(t: string): boolean {
  return normalizarTelefono(t).length >= MIN_DIGITOS_TELEFONO;
}

/**
 * Clave para comparar teléfonos: los últimos 10 dígitos (número nacional argentino sin 0 ni 15),
 * así "2804 111111" y "+54 9 2804 111111" se reconocen como el mismo número.
 */
export function claveTelefono(t: string): string {
  const d = normalizarTelefono(t);
  return d.length > 10 ? d.slice(-10) : d;
}

export function mismoTelefono(a: string, b: string): boolean {
  return !!a && !!b && claveTelefono(a) === claveTelefono(b);
}
