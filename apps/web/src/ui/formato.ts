const moneda = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 });

export const pesos = (n: number): string => moneda.format(n);

const ESTADOS: Record<string, string> = {
  pendiente: 'Pendiente',
  confirmada: 'Confirmada',
  liberada: 'Liberada por plazo',
  rechazada: 'Rechazada',
  cancelada_cliente_a_tiempo: 'Cancelada a tiempo',
  cancelada_cliente_tardia: 'Cancelada fuera de término',
  cancelada_dueno: 'Cancelada por la cancha',
  completada: 'Jugada',
};

export const nombreEstado = (e: string): string => ESTADOS[e] ?? e;

/** "domingo 29 de nov" → "Domingo 29 de nov" (solo la primera letra). */
export const capitalizar = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
