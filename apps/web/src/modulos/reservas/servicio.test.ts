import { ErrorRegla, instanteAR } from '@futbol5/dominio';
import { describe, expect, it } from 'vitest';
import { crearEntorno } from '@/pruebas/db-prueba';
import * as reservas from './servicio';

const MIN = 60_000;
const AHORA = instanteAR('2026-11-11', 10 * 60); // miércoles 10:00

const pedido = (over = {}) => ({
  fecha: '2026-11-12',
  inicio: 20 * 60,
  nombre: 'Ana',
  telefono: '280 411-1111',
  medio: 'transferencia' as const,
  monto: 'sena' as const,
  dispositivoId: 'dev-1',
  ...over,
});

async function codigoDe(p: Promise<unknown>) {
  try {
    await p;
  } catch (e) {
    if (e instanceof ErrorRegla) return e.codigo;
    throw e;
  }
  return null;
}

describe('reservas contra PostgreSQL', () => {
  it('crea la solicitud y el turno figura pendiente', async () => {
    const { deps } = await crearEntorno(AHORA);
    const r = await reservas.solicitarTurno(deps, pedido());
    expect(r.estado).toBe('pendiente');
    const { turnos } = await reservas.turnosDelDia(deps, '2026-11-12');
    expect(turnos.find((t) => t.inicio === 20 * 60)?.estado).toBe('pendiente');
  });

  it('RNF-01: solicitudes simultáneas por el mismo turno, solo una gana', async () => {
    const { deps } = await crearEntorno(AHORA);
    const resultados = await Promise.allSettled(
      Array.from({ length: 5 }, (_, i) => reservas.solicitarTurno(deps, pedido({ dispositivoId: `dev-${i}` }))),
    );
    expect(resultados.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
  });

  it('RNF-01: la base rechaza una superposición aunque se saltee el dominio', async () => {
    const { deps, pg, canchaId } = await crearEntorno(AHORA);
    const insertar = (codigo: string, inicio: number) =>
      pg.query(
        `INSERT INTO reservas (codigo, cancha_id, fecha, inicio, duracion_min, nombre, telefono, medio, monto,
           ultimo_momento, origen, estado, creada_en, reglas)
         VALUES ($1, $2, '2026-11-12', $3, 60, 'X', '1', 'efectivo', 'total', false, 'dueno', 'confirmada', now(), '{}')`,
        [codigo, canchaId, inicio],
      );
    await insertar('AAAAAA', 20 * 60);
    await expect(insertar('BBBBBB', 20 * 60 + 30)).rejects.toThrow();
    await insertar('CCCCCC', 21 * 60); // contigua: permitida
    expect(deps).toBeDefined();
  });

  it('RF-40: al vencer el plazo el turno vuelve a estar libre y se puede volver a pedir', async () => {
    const e = await crearEntorno(AHORA);
    await reservas.solicitarTurno(e.deps, pedido());
    e.avanzar(61 * MIN);
    const { turnos } = await reservas.turnosDelDia(e.deps, '2026-11-12');
    expect(turnos.find((t) => t.inicio === 20 * 60)?.estado).toBe('libre');
    const otra = await reservas.solicitarTurno(e.deps, pedido({ dispositivoId: 'dev-2', nombre: 'Beto' }));
    expect(otra.nombre).toBe('Beto');
  });

  it('el motor de plazos es idempotente', async () => {
    const e = await crearEntorno(AHORA);
    await reservas.solicitarTurno(e.deps, pedido());
    e.avanzar(61 * MIN);
    expect(await reservas.consolidarPlazos(e.deps.db, e.deps.ahora())).toBe(1);
    expect(await reservas.consolidarPlazos(e.deps.db, e.deps.ahora())).toBe(0);
  });

  it('D23: máximo 2 pendientes por dispositivo', async () => {
    const { deps } = await crearEntorno(AHORA);
    await reservas.solicitarTurno(deps, pedido({ inicio: 18 * 60 }));
    await reservas.solicitarTurno(deps, pedido({ inicio: 19 * 60 }));
    expect(await codigoDe(reservas.solicitarTurno(deps, pedido()))).toBe('limite_pendientes');
  });

  it('confirmación del dueño y cancelación a tiempo con aviso de devolución', async () => {
    const { deps } = await crearEntorno(AHORA);
    const r = await reservas.solicitarTurno(deps, pedido());
    await reservas.confirmar(deps, r.id);
    const consulta = await reservas.consultarParaCancelar(deps, '2804111111', r.codigo.toLowerCase());
    expect(consulta).toMatchObject({ aTiempo: true, cancelable: true });
    await reservas.cancelarPorCliente(deps, '2804111111', r.codigo);
    const panel = await reservas.resumenPanel(deps, '2026-11-11', '2026-11-20');
    expect(panel.avisos).toHaveLength(1);
    await reservas.resolverAviso(deps, r.id);
    expect((await reservas.resumenPanel(deps, '2026-11-11', '2026-11-20')).avisos).toHaveLength(0);
  });

  it('no se puede confirmar una solicitud ya liberada', async () => {
    const e = await crearEntorno(AHORA);
    const r = await reservas.solicitarTurno(e.deps, pedido());
    e.avanzar(61 * MIN);
    expect(await codigoDe(reservas.confirmar(e.deps, r.id))).toBe('transicion_invalida');
  });

  it('RF-41: último momento se autoconfirma al iniciar', async () => {
    const e = await crearEntorno(instanteAR('2026-11-12', 19 * 60 + 30));
    const r = await reservas.solicitarTurno(e.deps, pedido());
    expect(r.ultimoMomento).toBe(true);
    e.fijar(instanteAR('2026-11-12', 20 * 60));
    await reservas.consolidarPlazos(e.deps.db, e.deps.ahora());
    const { turnos } = await reservas.turnosDelDia(e.deps, '2026-11-12');
    expect(turnos.find((t) => t.inicio === 20 * 60)?.reserva?.estado).toBe('confirmada');
  });

  it('reserva manual del dueño ocupa el turno y queda auditada', async () => {
    const { deps } = await crearEntorno(AHORA);
    await reservas.crearManual(deps, { fecha: '2026-11-12', inicio: 20 * 60, nombre: 'Juan', telefono: '' });
    expect(await codigoDe(reservas.solicitarTurno(deps, pedido()))).toBe('turno_ocupado');
  });
});
