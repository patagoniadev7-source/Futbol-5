/** Fecha calendario en hora de Argentina, formato YYYY-MM-DD. */
export type Fecha = string;
/** Minutos desde la medianoche (0..1440). */
export type Minutos = number;

// RNF-09: todas las reglas usan la hora oficial de Argentina (UTC-3, sin horario de verano).
export const OFFSET_AR_MIN = -180;
export const MS_MIN = 60_000;
export const MS_HORA = 3_600_000;
const MS_DIA = 86_400_000;

const FORMATO_FECHA = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Descompone una fecha YYYY-MM-DD. Lanza si el formato es inválido. */
function partes(fecha: Fecha): [number, number, number] {
  const m = FORMATO_FECHA.exec(fecha);
  if (!m) throw new RangeError(`Fecha inválida: ${fecha}`);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

export function esFechaValida(fecha: string): fecha is Fecha {
  if (!FORMATO_FECHA.test(fecha)) return false;
  const [a, m, d] = partes(fecha);
  return new Date(Date.UTC(a, m - 1, d)).toISOString().slice(0, 10) === fecha;
}

/** Convierte un instante (epoch ms) a fecha y minutos en hora de Argentina. */
export function aHoraAR(ms: number): { fecha: Fecha; minutos: Minutos; diaSemana: number } {
  const d = new Date(ms + OFFSET_AR_MIN * MS_MIN);
  const fecha = d.toISOString().slice(0, 10);
  return { fecha, minutos: d.getUTCHours() * 60 + d.getUTCMinutes(), diaSemana: d.getUTCDay() };
}

/** Instante (epoch ms) de una fecha y minuto en hora de Argentina. */
export function instanteAR(fecha: Fecha, minutos: Minutos): number {
  const [a, m, d] = partes(fecha);
  return Date.UTC(a, m - 1, d) + (minutos - OFFSET_AR_MIN) * MS_MIN;
}

export function sumarDias(fecha: Fecha, dias: number): Fecha {
  const [a, m, d] = partes(fecha);
  return new Date(Date.UTC(a, m - 1, d) + dias * MS_DIA).toISOString().slice(0, 10);
}

export function diaSemana(fecha: Fecha): number {
  const [a, m, d] = partes(fecha);
  return new Date(Date.UTC(a, m - 1, d)).getUTCDay();
}

/**
 * Regla A (D50): el período va de la fecha al mismo día del mes siguiente.
 * Punto abierto A7: si el mes siguiente no tiene ese día, la preview usa el último día
 * de ese mes (31/01 -> 28/02). Debe confirmarlo el dueño del proyecto.
 */
export function mismoDiaMesSiguiente(fecha: Fecha): Fecha {
  const [a, m, d] = partes(fecha);
  const ultimo = new Date(Date.UTC(a, m + 1, 0)).getUTCDate(); // último día del mes siguiente
  return new Date(Date.UTC(a, m, Math.min(d, ultimo))).toISOString().slice(0, 10);
}

export function hhmm(min: Minutos): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function parseHHMM(txt: string): Minutos {
  const m = /^(\d{1,2}):(\d{2})$/.exec(txt.trim());
  if (!m) throw new RangeError(`Hora inválida: ${txt}`);
  return Number(m[1]) * 60 + Number(m[2]);
}

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const DIAS_CORTOS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export const nombreDia = (i: number): string => DIAS[i] ?? '';
export const nombreDiaCorto = (i: number): string => DIAS_CORTOS[i] ?? '';

export function fechaLarga(fecha: Fecha): string {
  const [, m, d] = partes(fecha);
  return `${nombreDia(diaSemana(fecha))} ${d} de ${MESES[m - 1] ?? ''}`;
}

export function fechaCorta(fecha: Fecha): string {
  const [, m, d] = partes(fecha);
  return `${d}/${m}`;
}

export function duracionTexto(ms: number): string {
  if (ms <= 0) return '0 min';
  const min = Math.ceil(ms / MS_MIN);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const r = min % 60;
  if (h < 48) return r ? `${h} h ${r} min` : `${h} h`;
  return `${Math.floor(h / 24)} días`;
}
