/** Extrae el código SQLSTATE de un error de Postgres, aunque venga envuelto por el ORM. */
export function codigoPostgres(e: unknown): string | undefined {
  for (let actual: unknown = e, i = 0; actual && i < 5; i++) {
    const c = (actual as { code?: unknown }).code;
    if (typeof c === 'string' && /^[0-9A-Z]{5}$/.test(c)) return c;
    actual = (actual as { cause?: unknown }).cause;
  }
  return undefined;
}

export const VIOLACION_EXCLUSION = '23P01';
export const VIOLACION_UNICIDAD = '23505';
