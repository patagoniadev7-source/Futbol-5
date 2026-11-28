import { describe, expect, it } from 'vitest';
import { ErrorRegla, configuracionPorDefecto, crearRenovacion, crearSolicitudSerie, instanteAR, puedeRenovar, reservaDeSerie } from '../index';

const AHORA = instanteAR('2026-11-11', 10 * 60); // miércoles
const config = { ...configuracionPorDefecto(), precio: 40000, sena: 10000 };
const ctx = { ahora: AHORA, config, telefonoBloqueado: false, codigo: 'HF2345' };
const datos = { canchaId: 'c1', diaSemana: 4, inicio: 20 * 60, nombre: 'Equipo Azul', telefono: '2804 222222' };

describe('serie de hora fija', () => {
  it('pedida el miércoles 11/11 para jueves 20 h: período del 12/11 al 10/12', () => {
    const s = crearSolicitudSerie(datos, ctx);
    expect(s.fechas).toEqual(['2026-11-12', '2026-11-19', '2026-11-26', '2026-12-03', '2026-12-10']);
    expect(s.estado).toBe('solicitada');
  });
  it('rechaza días cerrados, horarios fuera de grilla y teléfonos bloqueados', () => {
    const cerrado = { ...config, horarios: config.horarios.map((h, i) => (i === 4 ? { ...h, abierto: false } : h)) as unknown as typeof config.horarios };
    expect(() => crearSolicitudSerie(datos, { ...ctx, config: cerrado })).toThrow(ErrorRegla);
    expect(() => crearSolicitudSerie({ ...datos, inicio: 9 * 60 }, ctx)).toThrow(/no corresponde/);
    expect(() => crearSolicitudSerie(datos, { ...ctx, telefonoBloqueado: true })).toThrow(/No es posible/);
  });
  it('renovación: hasta el día anterior al período siguiente, y encadena fechas', () => {
    const s = { ...crearSolicitudSerie(datos, ctx), id: 's1', estado: 'aprobada' as const };
    expect(puedeRenovar(s, instanteAR('2026-12-16', 23 * 60))).toBe(true);
    expect(puedeRenovar(s, instanteAR('2026-12-17', 0))).toBe(false);
    const r = crearRenovacion(s, { ...ctx, ahora: instanteAR('2026-12-01', 12 * 60) });
    expect(r.fechas[0]).toBe('2026-12-17');
    expect(r.serieAnteriorId).toBe('s1');
  });
  it('cada fecha es una reserva pendiente de seña que vence 2 h antes', () => {
    const s = { ...crearSolicitudSerie(datos, ctx), id: 's1' };
    const r = reservaDeSerie(s, '2026-11-19', { ahora: AHORA, config, codigo: 'X' });
    expect(r).toMatchObject({ estado: 'pendiente', monto: 'sena', serieId: 's1', venceEn: instanteAR('2026-11-19', 18 * 60) });
  });
});
