import { ErrorRegla } from '../comun/errores';
import { aHoraAR, type Fecha, type Minutos } from '../comun/tiempo';
import { normalizarTelefono } from '../clientes/telefono';
import type { Configuracion } from '../configuracion/tipos';
import { congelarReglas, validarDatosCliente, validarNoBloqueado } from '../reservas/solicitud';
import type { NuevaReserva } from '../reservas/tipos';
import { esFranjaDeLaGrilla } from '../turnos/grilla';
import { fechasDelPeriodo, limiteRenovacion, primeraFecha, primeraFechaSiguientePeriodo, vencimientoSemanal } from './periodo';

export type EstadoSerie = 'solicitada' | 'aprobada' | 'rechazada';

export interface Serie {
  id: string;
  codigo: string;
  canchaId: string;
  diaSemana: number;
  inicio: Minutos;
  duracionMin: number;
  nombre: string;
  telefono: string;
  fechas: Fecha[];
  estado: EstadoSerie;
  serieAnteriorId: string | null;
}

export type NuevaSerie = Omit<Serie, 'id'> & { creadaEn: number };

export interface DatosSerie {
  canchaId: string;
  diaSemana: number;
  inicio: Minutos;
  nombre: string;
  telefono: string;
}

interface ContextoSerie {
  ahora: number;
  config: Configuracion;
  telefonoBloqueado: boolean;
  codigo: string;
}

function validarHorario(config: Configuracion, fechas: readonly Fecha[], inicio: Minutos): void {
  // Se valida contra la grilla vigente de cada fecha: si algún día está cerrado se omitirá al aprobar,
  // pero el horario tiene que existir en al menos una fecha del período.
  if (!fechas.some((f) => esFranjaDeLaGrilla(config, f, inicio)))
    throw new ErrorRegla('fuera_de_horario', 'Ese horario no corresponde a un turno de la cancha ese día.');
}

/** RF-12: solicitud de hora fija. No ocupa horarios hasta que el dueño la aprueba (RF-34). */
export function crearSolicitudSerie(d: DatosSerie, ctx: ContextoSerie): NuevaSerie {
  validarDatosCliente(d.nombre, d.telefono);
  validarNoBloqueado(ctx.telefonoBloqueado);
  if (!Number.isInteger(d.diaSemana) || d.diaSemana < 0 || d.diaSemana > 6)
    throw new ErrorRegla('datos_invalidos', 'Elija un día de la semana.');
  if (!ctx.config.horarios[d.diaSemana]?.abierto)
    throw new ErrorRegla('dia_cerrado', 'La cancha no abre ese día de la semana.');
  const fechas = fechasDelPeriodo(primeraFecha(d.diaSemana, d.inicio, ctx.ahora));
  validarHorario(ctx.config, fechas, d.inicio);
  return {
    codigo: ctx.codigo,
    canchaId: d.canchaId,
    diaSemana: d.diaSemana,
    inicio: d.inicio,
    duracionMin: ctx.config.duracionMin,
    nombre: d.nombre.trim(),
    telefono: normalizarTelefono(d.telefono),
    fechas,
    estado: 'solicitada',
    serieAnteriorId: null,
    creadaEn: ctx.ahora,
  };
}

/** D50: la renovación se pide hasta el día anterior a la primera fecha del período siguiente. */
export function puedeRenovar(serie: Pick<Serie, 'estado' | 'fechas'>, ahora: number): boolean {
  const ultima = serie.fechas.at(-1);
  if (serie.estado !== 'aprobada' || !ultima) return false;
  return aHoraAR(ahora).fecha <= limiteRenovacion(ultima);
}

/** RF-13: crea la solicitud del período siguiente, con el mismo día, horario y cliente. */
export function crearRenovacion(anterior: Serie, ctx: ContextoSerie): NuevaSerie {
  validarNoBloqueado(ctx.telefonoBloqueado);
  if (!puedeRenovar(anterior, ctx.ahora))
    throw new ErrorRegla('fuera_de_plazo', 'El plazo para renovar esta hora fija ya venció. Puede pedir una nueva.');
  const ultima = anterior.fechas.at(-1)!;
  const fechas = fechasDelPeriodo(primeraFechaSiguientePeriodo(ultima));
  validarHorario(ctx.config, fechas, anterior.inicio);
  return {
    codigo: ctx.codigo,
    canchaId: anterior.canchaId,
    diaSemana: anterior.diaSemana,
    inicio: anterior.inicio,
    duracionMin: ctx.config.duracionMin,
    nombre: anterior.nombre,
    telefono: anterior.telefono,
    fechas,
    estado: 'solicitada',
    serieAnteriorId: anterior.id,
    creadaEn: ctx.ahora,
  };
}

/**
 * RF-34, D44: cada fecha aprobada es una reserva pendiente de su seña semanal, que vence N horas
 * antes del turno. Supuesto (A6, abierto): la primera fecha usa la misma regla.
 */
export function reservaDeSerie(
  serie: Serie,
  fecha: Fecha,
  ctx: { ahora: number; config: Configuracion; codigo: string },
): NuevaReserva {
  return {
    codigo: ctx.codigo,
    canchaId: serie.canchaId,
    fecha,
    inicio: serie.inicio,
    duracionMin: serie.duracionMin,
    nombre: serie.nombre,
    telefono: serie.telefono,
    medio: 'transferencia',
    monto: 'sena',
    ultimoMomento: false,
    origen: 'cliente',
    estado: 'pendiente',
    creadaEn: ctx.ahora,
    venceEn: vencimientoSemanal(ctx.config, { fecha, inicio: serie.inicio }, ctx.ahora),
    reglas: congelarReglas(ctx.config),
    serieId: serie.id,
    dispositivoId: null,
    aviso: null,
  };
}
