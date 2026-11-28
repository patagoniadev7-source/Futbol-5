import { ErrorRegla } from '../comun/errores';
import { esTelefonoValido, mismoTelefono, normalizarTelefono } from './telefono';

/** RF-36: teléfono bloqueado por abuso. Solo impide nuevas solicitudes del cliente. */
export interface TelefonoBloqueado {
  telefono: string;
  motivo: string;
  en: number;
}

export function buscarBloqueo(bloqueados: readonly TelefonoBloqueado[], telefono: string): TelefonoBloqueado | undefined {
  return bloqueados.find((b) => mismoTelefono(b.telefono, telefono));
}

export function crearBloqueo(
  d: { telefono: string; motivo: string },
  bloqueados: readonly TelefonoBloqueado[],
  ahora: number,
): TelefonoBloqueado {
  if (!esTelefonoValido(d.telefono)) throw new ErrorRegla('datos_invalidos', 'Ingrese un teléfono válido, con código de área.');
  if (buscarBloqueo(bloqueados, d.telefono)) throw new ErrorRegla('datos_invalidos', 'Ese teléfono ya está bloqueado.');
  return { telefono: normalizarTelefono(d.telefono), motivo: d.motivo.trim() || 'Sin motivo indicado', en: ahora };
}
