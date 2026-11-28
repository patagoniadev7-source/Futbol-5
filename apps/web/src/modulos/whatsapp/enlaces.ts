import { fechaLarga, hhmm, normalizarTelefono } from '@futbol5/dominio';

/**
 * D16: no hay API de WhatsApp; se generan enlaces wa.me con mensaje prellenado.
 * Un número argentino de 10 dígitos se completa con el prefijo móvil internacional 549.
 */
export function numeroInternacional(telefono: string): string {
  const d = normalizarTelefono(telefono);
  return d.length === 10 ? `549${d}` : d;
}

export function enlaceWhatsapp(telefono: string, mensaje: string): string {
  return `https://wa.me/${numeroInternacional(telefono)}?text=${encodeURIComponent(mensaje)}`;
}

interface DatosTurno {
  codigo: string;
  nombre: string;
  fecha: string;
  inicio: number;
}

const turno = (r: DatosTurno) => `${fechaLarga(r.fecha)} a las ${hhmm(r.inicio)}`;

/** RF-08: del cliente al dueño, con el código de reserva. */
export const mensajeClienteADueno = (r: DatosTurno) =>
  `Hola, soy ${r.nombre}. Pedí el turno del ${turno(r)}. Mi código de reserva es ${r.codigo}.`;

/** RF-23: del dueño al cliente. */
export const mensajeConfirmacion = (r: DatosTurno, cancha: string) =>
  `Hola ${r.nombre}, te confirmamos el turno del ${turno(r)} en ${cancha}. Código: ${r.codigo}. ¡Te esperamos!`;

export const mensajeRecordatorioPago = (r: DatosTurno, cancha: string) =>
  `Hola ${r.nombre}, te escribimos de ${cancha} por tu solicitud del ${turno(r)} (código ${r.codigo}). ¿Pudiste enviar el comprobante?`;
