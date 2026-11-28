import { ErrorRegla } from '../comun/errores';
import type { Configuracion } from './tipos';

/** Valida una configuración completa antes de guardarla. Devuelve la lista de problemas. */
export function problemasDeConfiguracion(c: Configuracion): string[] {
  const p: string[] = [];
  const entero = (n: number) => Number.isInteger(n);
  if (!entero(c.duracionMin) || c.duracionMin < 15 || c.duracionMin > 240)
    p.push('La duración del turno debe estar entre 15 y 240 minutos.');
  if (!entero(c.desfaseInicioMin) || c.desfaseInicioMin < 0 || c.desfaseInicioMin >= c.duracionMin)
    p.push('El desfase de inicio debe ser menor que la duración del turno.');
  c.horarios.forEach((h, i) => {
    if (h.abierto && (h.desde < 0 || h.hasta > 1440 || h.desde >= h.hasta))
      p.push(`El horario del día ${i} es inválido.`);
  });
  if (c.precio < 0 || c.sena < 0) p.push('El precio y la seña no pueden ser negativos.');
  if (c.sena > c.precio) p.push('La seña no puede superar el precio del turno.');
  if (c.ventanaCancelacionHoras < 0) p.push('La ventana de cancelación no puede ser negativa.');
  if (!entero(c.plazoPagoMin) || c.plazoPagoMin < 5) p.push('El plazo de pago debe ser de al menos 5 minutos.');
  if (c.limiteHoraFijaHoras < 0) p.push('El límite de la hora fija no puede ser negativo.');
  if (!entero(c.maxPendientesPorDispositivo) || c.maxPendientesPorDispositivo < 1)
    p.push('El máximo de solicitudes pendientes debe ser al menos 1.');
  return p;
}

export function validarConfiguracion(c: Configuracion): void {
  const p = problemasDeConfiguracion(c);
  if (p.length) throw new ErrorRegla('datos_invalidos', p.join(' '));
}
