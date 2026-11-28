import { describe, expect, it } from 'vitest';
import {
  ErrorRegla,
  aHoraAR,
  buscarBloqueo,
  cancelarPorCliente,
  cancelarPorDueno,
  configuracionPorDefecto,
  crearBloqueo,
  crearReservaManual,
  crearSolicitud,
  dentroDelHorizonte,
  estadoEfectivo,
  eventoAutomatico,
  fechasDelPeriodo,
  franjasDelDia,
  generarCodigo,
  instanteAR,
  limiteRenovacion,
  mismoDiaMesSiguiente,
  planificarSerie,
  problemasDeConfiguracion,
  transicionar,
  vencimientoSemanal,
  type Configuracion,
  type DatosSolicitud,
  type Franja,
  type Reserva,
} from './index';

const MIN = 60_000;
const H = 60 * MIN;
// Miércoles 11/11/2026 10:00 en Argentina.
const AHORA = instanteAR('2026-11-11', 10 * 60);

const config = (over: Partial<Configuracion> = {}): Configuracion => ({
  ...configuracionPorDefecto(),
  precio: 40000,
  sena: 10000,
  ...over,
});

const pedido = (over: Partial<DatosSolicitud> = {}): DatosSolicitud => ({
  canchaId: 'c1',
  fecha: '2026-11-12',
  inicio: 20 * 60,
  nombre: 'Ana',
  telefono: '280 411-1111',
  medio: 'transferencia',
  monto: 'sena',
  dispositivoId: 'dev-1',
  ...over,
});

const ctx = (over: Partial<Parameters<typeof crearSolicitud>[1]> = {}) => ({
  ahora: AHORA,
  config: config(),
  ocupadas: [] as Franja[],
  pendientesDelDispositivo: 0,
  telefonoBloqueado: false,
  codigo: 'ABC234',
  ...over,
});

const reserva = (over: Partial<Reserva> = {}): Reserva => ({ id: 'r1', ...crearSolicitud(pedido(), ctx()), ...over });

const codigoError = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    if (e instanceof ErrorRegla) return e.codigo;
    throw e;
  }
  return null;
};

describe('tiempo', () => {
  it('convierte a hora de Argentina (UTC-3)', () => {
    expect(aHoraAR(Date.UTC(2026, 10, 12, 2, 30))).toMatchObject({ fecha: '2026-11-11', minutos: 23 * 60 + 30 });
  });
  it('Regla A: mismo día del mes siguiente, acotado a fin de mes (A7, supuesto)', () => {
    expect(mismoDiaMesSiguiente('2026-11-05')).toBe('2026-12-05');
    expect(mismoDiaMesSiguiente('2027-01-31')).toBe('2027-02-28');
    expect(mismoDiaMesSiguiente('2028-01-31')).toBe('2028-02-29');
    expect(mismoDiaMesSiguiente('2026-12-15')).toBe('2027-01-15');
  });
  it('rechaza fechas mal formadas', () => {
    expect(() => instanteAR('2026-1-1', 0)).toThrow(RangeError);
  });
});

describe('configuración', () => {
  it('la configuración por defecto es válida', () => {
    expect(problemasDeConfiguracion(config())).toEqual([]);
  });
  it('detecta seña mayor al precio y duración absurda', () => {
    expect(problemasDeConfiguracion(config({ sena: 50000, duracionMin: 5 }))).toHaveLength(2);
  });
});

describe('grilla de turnos', () => {
  it('genera turnos de 60 min en punto dentro del horario (jueves 14 a 24)', () => {
    const f = franjasDelDia(config(), '2026-11-12');
    expect(f).toHaveLength(10);
    expect(f[0]?.inicio).toBe(14 * 60);
    expect(f.at(-1)?.inicio).toBe(23 * 60);
  });
  it('respeta duración y desfase configurables', () => {
    const f = franjasDelDia(config({ duracionMin: 90, desfaseInicioMin: 30 }), '2026-11-12');
    expect(f.map((x) => x.inicio)).toEqual([14.5 * 60, 16 * 60, 17.5 * 60, 19 * 60, 20.5 * 60, 22 * 60]);
  });
  it('no genera turnos en días cerrados', () => {
    expect(franjasDelDia(config({ cerrados: [{ fecha: '2026-11-12', motivo: 'Feriado' }] }), '2026-11-12')).toEqual([]);
  });
  it('horizonte de un mes (D56)', () => {
    expect(dentroDelHorizonte('2026-12-11', AHORA)).toBe(true);
    expect(dentroDelHorizonte('2026-12-12', AHORA)).toBe(false);
    expect(dentroDelHorizonte('2026-11-10', AHORA)).toBe(false);
  });
});

describe('solicitud del cliente', () => {
  it('crea una pendiente con plazo de 60 min y reglas congeladas', () => {
    const r = crearSolicitud(pedido(), ctx());
    expect(r).toMatchObject({ estado: 'pendiente', venceEn: AHORA + 60 * MIN, monto: 'sena', telefono: '2804111111' });
    expect(r.reglas).toEqual({ precio: 40000, sena: 10000, ventanaCancelacionHoras: 12 });
  });
  it('impide la doble reserva de la misma franja', () => {
    const ocupadas = [{ fecha: '2026-11-12', inicio: 20 * 60, duracionMin: 60 }];
    expect(codigoError(() => crearSolicitud(pedido(), ctx({ ocupadas })))).toBe('turno_ocupado');
  });
  it('rechaza horarios fuera de la grilla', () => {
    expect(codigoError(() => crearSolicitud(pedido({ inicio: 20 * 60 + 15 }), ctx()))).toBe('fuera_de_horario');
  });
  it('aplica el límite de pendientes por dispositivo (D23)', () => {
    expect(codigoError(() => crearSolicitud(pedido(), ctx({ pendientesDelDispositivo: 2 })))).toBe('limite_pendientes');
  });
  it('rechaza teléfonos bloqueados sin revelar el motivo (RF-36)', () => {
    expect(codigoError(() => crearSolicitud(pedido(), ctx({ telefonoBloqueado: true })))).toBe('telefono_bloqueado');
  });
  it('último momento: sin seña, se abona al llegar, vence a la hora de inicio (D46, D61)', () => {
    const ahora = instanteAR('2026-11-12', 19 * 60 + 30);
    const r = crearSolicitud(pedido(), ctx({ ahora }));
    expect(r).toMatchObject({ ultimoMomento: true, monto: 'completo_al_llegar', medio: 'efectivo' });
    expect(r.venceEn).toBe(instanteAR('2026-11-12', 20 * 60));
  });
  it('en efectivo se abona el total', () => {
    expect(crearSolicitud(pedido({ medio: 'efectivo' }), ctx()).monto).toBe('total');
  });
  it('la reserva manual del dueño queda confirmada', () => {
    const r = crearReservaManual({ canchaId: 'c1', fecha: '2026-11-12', inicio: 18 * 60, nombre: 'Juan', telefono: '' }, ctx());
    expect(r).toMatchObject({ estado: 'confirmada', origen: 'dueno', venceEn: null });
  });
});

describe('máquina de estados', () => {
  it('permite confirmar una pendiente y no una liberada', () => {
    expect(transicionar('pendiente', 'confirmar')).toBe('confirmada');
    expect(codigoError(() => transicionar('liberada', 'confirmar'))).toBe('transicion_invalida');
  });
});

describe('motor de plazos', () => {
  it('libera la pendiente al vencer el plazo, y es idempotente', () => {
    const r = reserva();
    expect(eventoAutomatico(r, AHORA + 59 * MIN)).toBeNull();
    expect(eventoAutomatico(r, AHORA + 60 * MIN)).toBe('vencer_plazo');
    expect(estadoEfectivo(r, AHORA + 60 * MIN)).toBe('liberada');
    expect(eventoAutomatico({ ...r, estado: 'liberada' }, AHORA + 60 * MIN)).toBeNull();
  });
  it('autoconfirma el último momento a la hora de inicio', () => {
    const ahora = instanteAR('2026-11-12', 19 * 60 + 30);
    const r: Reserva = { id: 'r', ...crearSolicitud(pedido(), ctx({ ahora })) };
    expect(eventoAutomatico(r, instanteAR('2026-11-12', 20 * 60))).toBe('autoconfirmar');
  });
  it('completa la confirmada al terminar el turno', () => {
    const r = reserva({ estado: 'confirmada', venceEn: null });
    expect(eventoAutomatico(r, instanteAR('2026-11-12', 21 * 60))).toBe('completar');
  });
});

describe('cancelación', () => {
  it('a tiempo, confirmada: aviso de devolución (D12)', () => {
    const r = reserva({ estado: 'confirmada' });
    expect(cancelarPorCliente(r, AHORA)).toEqual({
      estado: 'cancelada_cliente_a_tiempo',
      aviso: { motivo: 'devolver_o_reprogramar', resuelto: false },
      aTiempo: true,
    });
  });
  it('tardía: la seña queda para la cancha', () => {
    const r = reserva({ estado: 'confirmada' });
    const res = cancelarPorCliente(r, instanteAR('2026-11-12', 10 * 60));
    expect(res.estado).toBe('cancelada_cliente_tardia');
    expect(res.aviso?.motivo).toBe('sena_retenida');
  });
  it('usa la ventana vigente al reservar, no la actual (D26)', () => {
    const r = reserva({ estado: 'confirmada', reglas: { precio: 1, sena: 1, ventanaCancelacionHoras: 2 } });
    expect(cancelarPorCliente(r, instanteAR('2026-11-12', 17 * 60)).aTiempo).toBe(true);
  });
  it('pendiente cancelada no genera aviso', () => {
    expect(cancelarPorCliente(reserva(), AHORA).aviso).toBeNull();
  });
  it('el dueño cancela una reserva de cliente y queda aviso', () => {
    expect(cancelarPorDueno(reserva({ estado: 'confirmada' })).aviso?.resuelto).toBe(false);
  });
});

describe('hora fija', () => {
  it('ejemplo de D50: pedida el jueves 5/11 incluye 5, 12, 19, 26/11 y 3/12', () => {
    expect(fechasDelPeriodo('2026-11-05')).toEqual(['2026-11-05', '2026-11-12', '2026-11-19', '2026-11-26', '2026-12-03']);
    expect(limiteRenovacion('2026-12-03')).toBe('2026-12-09');
  });
  it('omite fechas ocupadas (D37) y cerradas (D38)', () => {
    const c = config({ cerrados: [{ fecha: '2026-11-19', motivo: 'Feriado' }] });
    const plan = planificarSerie(
      c,
      { inicio: 20 * 60, duracionMin: 60, fechas: fechasDelPeriodo('2026-11-12') },
      [{ fecha: '2026-11-26', inicio: 20 * 60, duracionMin: 60 }],
      AHORA,
    );
    expect(plan.reservables).toEqual(['2026-11-12', '2026-12-03', '2026-12-10']);
    expect(plan.omitidas.map((o) => o.motivo)).toEqual(['cerrada', 'ocupada']);
  });
  it('cada fecha vence 2 h antes del turno (D44)', () => {
    expect(vencimientoSemanal(config(), { fecha: '2026-11-12', inicio: 20 * 60 }, AHORA)).toBe(
      instanteAR('2026-11-12', 18 * 60),
    );
  });
});

describe('utilidades', () => {
  it('código de reserva sin caracteres ambiguos', () => {
    const c = generarCodigo(() => 0.5);
    expect(c).toHaveLength(6);
    expect(c).not.toMatch(/[01IO]/);
  });
  it('reconoce el mismo teléfono con o sin prefijo internacional', () => {
    const b = crearBloqueo({ telefono: '2804 111111', motivo: '' }, [], AHORA);
    expect(buscarBloqueo([b], '+54 9 2804 111111')).toBeDefined();
    expect(H).toBe(3_600_000);
  });
});
