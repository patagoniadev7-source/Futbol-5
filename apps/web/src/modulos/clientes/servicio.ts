import { ErrorRegla, crearBloqueo, estaActiva, mismoTelefono, type Reserva } from '@futbol5/dominio';
import type { Deps } from '@/infra/db/tipos';
import { registrar } from '@/modulos/auditoria/repositorio';
import * as reservas from '@/modulos/reservas/repositorio';
import { canchaActual } from '@/modulos/reservas/servicio';
import * as repo from './repositorio';

/**
 * RF-36: impide nuevas solicitudes (turnos y horas fijas) desde ese teléfono. No toca las reservas
 * existentes: el dueño decide si rechaza o da de baja cada una. El dueño puede seguir cargando
 * reservas manuales a ese número, y el cliente puede cancelar las suyas.
 */
export async function bloquear(deps: Deps, telefono: string, motivo: string): Promise<void> {
  const ahora = deps.ahora();
  await deps.db.transaction(async (tx) => {
    const b = crearBloqueo({ telefono, motivo }, await repo.listarBloqueados(tx), ahora);
    await repo.bloquear(tx, b);
    await registrar(tx, ahora, `Bloqueó el teléfono ${b.telefono} (${b.motivo})`);
  });
}

export async function desbloquear(deps: Deps, telefono: string): Promise<void> {
  const ahora = deps.ahora();
  await deps.db.transaction(async (tx) => {
    if (!(await repo.desbloquear(tx, telefono))) throw new ErrorRegla('datos_invalidos', 'Ese teléfono no está bloqueado.');
    await registrar(tx, ahora, `Desbloqueó el teléfono ${telefono}`);
  });
}

export interface Bloqueado {
  telefono: string;
  motivo: string;
  en: number;
  activas: Reserva[];
}

/** Bloqueados con sus reservas activas, para que el dueño decida qué hacer con cada una. */
export async function listar(deps: Deps): Promise<Bloqueado[]> {
  const c = await canchaActual(deps.db);
  const [bloqueados, activas] = await Promise.all([
    repo.listarBloqueados(deps.db),
    reservas.porEstado(deps.db, c.id, ['pendiente', 'confirmada']),
  ]);
  return bloqueados.map((b) => ({
    ...b,
    activas: activas.filter((r) => estaActiva(r.estado) && mismoTelefono(r.telefono, b.telefono)),
  }));
}
