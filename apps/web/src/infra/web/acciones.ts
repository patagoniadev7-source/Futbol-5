import 'server-only';
import { ErrorRegla } from '@futbol5/dominio';

export type ResultadoAccion<T = void> = { ok: true; datos: T; mensaje?: string } | { ok: false; error: string };

/**
 * Ejecuta un caso de uso y traduce los errores: las reglas de negocio se muestran tal cual,
 * los errores técnicos se registran y se responden con un mensaje genérico (no se filtran detalles).
 */
export async function ejecutar<T>(fn: () => Promise<T>, mensaje?: string): Promise<ResultadoAccion<T>> {
  try {
    const datos = await fn();
    return mensaje === undefined ? { ok: true, datos } : { ok: true, datos, mensaje };
  } catch (e) {
    if (e instanceof ErrorRegla) return { ok: false, error: e.message };
    // Las redirecciones de Next se implementan como excepciones: hay que dejarlas pasar.
    if (e && typeof e === 'object' && 'digest' in e && String((e as { digest: unknown }).digest).startsWith('NEXT_')) throw e;
    console.error(e);
    return { ok: false, error: 'Ocurrió un error inesperado. Intente nuevamente.' };
  }
}

export const texto = (f: FormData, campo: string): string => {
  const v = f.get(campo);
  return typeof v === 'string' ? v : '';
};

export const entero = (f: FormData, campo: string): number => {
  const n = Number(texto(f, campo));
  if (!Number.isFinite(n)) throw new ErrorRegla('datos_invalidos', `El campo ${campo} debe ser un número.`);
  return n;
};
