import type { AvisoDueno, Configuracion, ReglasCongeladas } from '@futbol5/dominio';
import { bigserial, boolean, date, integer, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

// Refleja migraciones/*.sql, que son la fuente de verdad (incluida la restricción de no superposición).
const ts = (nombre: string) => timestamp(nombre, { withTimezone: true, mode: 'date' });

export const canchas = pgTable('canchas', {
  id: uuid('id').primaryKey().defaultRandom(),
  nombre: text('nombre').notNull(),
  telefonoDueno: text('telefono_dueno').notNull(),
  config: jsonb('config').$type<Configuracion>().notNull(),
  creadaEn: ts('creada_en').notNull().defaultNow(),
});

export const datosBancarios = pgTable('datos_bancarios', {
  canchaId: uuid('cancha_id').primaryKey(),
  alias: text('alias').notNull(),
  cbu: text('cbu').notNull(),
  banco: text('banco').notNull(),
  titular: text('titular').notNull(),
  actualizadoEn: ts('actualizado_en').notNull().defaultNow(),
});

export const reservas = pgTable('reservas', {
  id: uuid('id').primaryKey().defaultRandom(),
  codigo: text('codigo').notNull(),
  canchaId: uuid('cancha_id').notNull(),
  fecha: date('fecha', { mode: 'string' }).notNull(),
  inicio: integer('inicio').notNull(),
  duracionMin: integer('duracion_min').notNull(),
  nombre: text('nombre').notNull(),
  telefono: text('telefono').notNull(),
  medio: text('medio', { enum: ['transferencia', 'efectivo'] }).notNull(),
  monto: text('monto', { enum: ['sena', 'total', 'completo_al_llegar'] }).notNull(),
  ultimoMomento: boolean('ultimo_momento').notNull(),
  origen: text('origen', { enum: ['cliente', 'dueno'] }).notNull(),
  estado: text('estado', {
    enum: [
      'pendiente',
      'confirmada',
      'liberada',
      'rechazada',
      'cancelada_cliente_a_tiempo',
      'cancelada_cliente_tardia',
      'cancelada_dueno',
      'completada',
    ],
  }).notNull(),
  creadaEn: ts('creada_en').notNull(),
  venceEn: ts('vence_en'),
  reglas: jsonb('reglas').$type<ReglasCongeladas>().notNull(),
  serieId: uuid('serie_id'),
  dispositivoId: text('dispositivo_id'),
  aviso: jsonb('aviso').$type<AvisoDueno>(),
});

export const eventosReserva = pgTable('eventos_reserva', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  reservaId: uuid('reserva_id').notNull(),
  en: ts('en').notNull(),
  texto: text('texto').notNull(),
});

export const telefonosBloqueados = pgTable('telefonos_bloqueados', {
  clave: text('clave').primaryKey(),
  telefono: text('telefono').notNull(),
  motivo: text('motivo').notNull(),
  en: ts('en').notNull(),
});

export const auditoria = pgTable('auditoria', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  en: ts('en').notNull(),
  accion: text('accion').notNull(),
  sensible: boolean('sensible').notNull(),
});

export const duenos = pgTable('duenos', {
  id: uuid('id').primaryKey().defaultRandom(),
  usuario: text('usuario').notNull(),
  hashContrasena: text('hash_contrasena').notNull(),
  unico: boolean('unico').notNull().default(true),
});

export const sesiones = pgTable('sesiones', {
  hashToken: text('hash_token').primaryKey(),
  duenoId: uuid('dueno_id').notNull(),
  creadaEn: ts('creada_en').notNull(),
  expiraEn: ts('expira_en').notNull(),
});

export const intentosIngreso = pgTable('intentos_ingreso', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  clave: text('clave').notNull(),
  en: ts('en').notNull(),
});

export interface FechaOmitida {
  fecha: string;
  motivo: 'ocupada' | 'cerrada' | 'pasada';
}

export const seriesHoraFija = pgTable('series_hora_fija', {
  id: uuid('id').primaryKey().defaultRandom(),
  codigo: text('codigo').notNull(),
  canchaId: uuid('cancha_id').notNull(),
  diaSemana: integer('dia_semana').notNull(),
  inicio: integer('inicio').notNull(),
  duracionMin: integer('duracion_min').notNull(),
  nombre: text('nombre').notNull(),
  telefono: text('telefono').notNull(),
  fechas: date('fechas', { mode: 'string' }).array().notNull(),
  omitidas: jsonb('omitidas').$type<FechaOmitida[]>().notNull(),
  estado: text('estado', { enum: ['solicitada', 'aprobada', 'rechazada'] }).notNull(),
  serieAnteriorId: uuid('serie_anterior_id'),
  creadaEn: ts('creada_en').notNull(),
});

export const esquema = {
  seriesHoraFija,
  canchas,
  datosBancarios,
  reservas,
  eventosReserva,
  telefonosBloqueados,
  auditoria,
  duenos,
  sesiones,
  intentosIngreso,
};
