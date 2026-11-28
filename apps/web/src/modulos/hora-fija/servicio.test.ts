import { ErrorRegla, instanteAR } from '@futbol5/dominio';
import { describe, expect, it } from 'vitest';
import { crearEntorno } from '@/pruebas/db-prueba';
import * as clientes from '@/modulos/clientes/servicio';
import * as reservas from '@/modulos/reservas/servicio';
import * as horaFija from './servicio';

const AHORA = instanteAR('2026-11-11', 10 * 60); // miércoles
const datos = { diaSemana: 4, inicio: 20 * 60, nombre: 'Equipo Azul', telefono: '2804 222222' };

describe('hora fija contra PostgreSQL', () => {
  it('solicitud sin ocupar horarios; al aprobar crea una pendiente por fecha y omite la ocupada (D37)', async () => {
    const { deps } = await crearEntorno(AHORA);
    const s = await horaFija.solicitar(deps, datos);
    expect((await reservas.turnosDelDia(deps, '2026-11-12')).turnos.find((t) => t.inicio === 20 * 60)?.estado).toBe('libre');

    await reservas.crearManual(deps, { fecha: '2026-11-26', inicio: 20 * 60, nombre: 'Previa', telefono: '' });
    expect(await horaFija.aprobar(deps, s.id)).toEqual({ reservadas: 4, omitidas: 1 });

    const panel = await horaFija.paraPanel(deps);
    expect(panel.solicitadas).toHaveLength(0);
    expect(panel.vigentes[0]?.reservas.map((r) => r.fecha)).toEqual(['2026-11-12', '2026-11-19', '2026-12-03', '2026-12-10']);
    expect(panel.vigentes[0]?.serie.omitidas).toEqual([{ fecha: '2026-11-26', motivo: 'ocupada' }]);
  });

  it('no se puede aprobar dos veces', async () => {
    const { deps } = await crearEntorno(AHORA);
    const s = await horaFija.solicitar(deps, datos);
    await horaFija.aprobar(deps, s.id);
    await expect(horaFija.aprobar(deps, s.id)).rejects.toThrow(ErrorRegla);
  });

  it('el cliente cancela una fecha y la serie continúa (RF-14)', async () => {
    const { deps } = await crearEntorno(AHORA);
    const s = await horaFija.solicitar(deps, datos);
    await horaFija.aprobar(deps, s.id);
    const c = await horaFija.consultar(deps, '+54 9 2804 222222'.replace(/\D/g, '').slice(-10), s.codigo);
    const segunda = c.fechas[1]!.reserva;
    await horaFija.cancelarFecha(deps, '2804222222', s.codigo, segunda.id);
    const despues = await horaFija.consultar(deps, '2804222222', s.codigo);
    expect(despues.fechas.map((f) => f.reserva.estado)).toEqual([
      'pendiente',
      'cancelada_cliente_a_tiempo',
      'pendiente',
      'pendiente',
      'pendiente',
    ]);
  });

  it('una fecha no confirmada se libera 2 h antes (RF-42)', async () => {
    const e = await crearEntorno(AHORA);
    const s = await horaFija.solicitar(e.deps, datos);
    await horaFija.aprobar(e.deps, s.id);
    e.fijar(instanteAR('2026-11-12', 18 * 60));
    expect((await reservas.turnosDelDia(e.deps, '2026-11-12')).turnos.find((t) => t.inicio === 20 * 60)?.estado).toBe('libre');
  });

  it('renovación una sola vez y dentro del plazo (RF-13)', async () => {
    const e = await crearEntorno(AHORA);
    const s = await horaFija.solicitar(e.deps, datos);
    await horaFija.aprobar(e.deps, s.id);
    e.fijar(instanteAR('2026-12-05', 12 * 60));
    expect((await horaFija.consultar(e.deps, '2804222222', s.codigo)).puedeRenovar).toBe(true);
    const r = await horaFija.renovar(e.deps, '2804222222', s.codigo);
    expect(r.fechas[0]).toBe('2026-12-17');
    await expect(horaFija.renovar(e.deps, '2804222222', s.codigo)).rejects.toThrow(/Ya pidió/);
  });

  it('un teléfono bloqueado no puede pedir hora fija ni turnos (RF-36)', async () => {
    const { deps } = await crearEntorno(AHORA);
    await clientes.bloquear(deps, '+54 9 2804 222222', 'No se presentó dos veces');
    await expect(horaFija.solicitar(deps, datos)).rejects.toThrow(/No es posible/);
    await expect(
      reservas.solicitarTurno(deps, { fecha: '2026-11-12', inicio: 20 * 60, nombre: 'Equipo Azul', telefono: '2804222222', medio: 'efectivo', monto: 'total', dispositivoId: 'd' }),
    ).rejects.toThrow(/No es posible/);
    await clientes.desbloquear(deps, '2804222222');
    expect(await clientes.listar(deps)).toEqual([]);
    await expect(horaFija.solicitar(deps, datos)).resolves.toBeDefined();
  });
});
