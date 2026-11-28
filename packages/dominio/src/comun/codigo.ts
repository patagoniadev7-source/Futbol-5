/** Alfabeto sin 0/O ni 1/I para evitar confusiones al dictar el código por WhatsApp. */
const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const LARGO_CODIGO = 6;

/**
 * Genera el código de reserva (D24). `azar` debe devolver valores en [0, 1).
 * En el servidor se inyecta una fuente criptográfica; en pruebas, una determinista.
 */
export function generarCodigo(azar: () => number): string {
  return Array.from({ length: LARGO_CODIGO }, () => ALFABETO[Math.floor(azar() * ALFABETO.length)]).join('');
}

export function normalizarCodigo(codigo: string): string {
  return codigo.trim().toUpperCase();
}
