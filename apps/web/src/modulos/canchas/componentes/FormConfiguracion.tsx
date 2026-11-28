'use client';
import { hhmm, nombreDia, type Configuracion } from '@futbol5/dominio';
import { useActionState } from 'react';
import { BotonEnviar } from '@/ui/BotonEnviar';
import { Formulario } from '@/ui/Formulario';
import { Mensaje } from '@/ui/Mensaje';
import { guardarConfiguracionAccion } from '../acciones';

interface Props {
  nombre: string;
  telefonoDueno: string;
  config: Configuracion;
}

// Lunes primero, como en un calendario argentino.
const ORDEN_DIAS = [1, 2, 3, 4, 5, 6, 0];

function Numero({ id, etiqueta, valor, min = 0, ayuda }: { id: string; etiqueta: string; valor: number; min?: number; ayuda?: string }) {
  return (
    <div className="campo">
      <label htmlFor={id}>{etiqueta}</label>
      <input id={id} name={id} type="number" inputMode="numeric" min={min} defaultValue={valor} required />
      {ayuda && <span className="suave">{ayuda}</span>}
    </div>
  );
}

export function FormConfiguracion({ nombre, telefonoDueno, config }: Props) {
  const [resultado, accion] = useActionState(guardarConfiguracionAccion, null);
  return (
    <Formulario accion={accion} className="pila">
      <Mensaje resultado={resultado} />
      <fieldset className="tarjeta pila">
        <legend className="etiqueta">Datos de la cancha</legend>
        <div className="grilla-2">
          <div className="campo">
            <label htmlFor="nombre">Nombre</label>
            <input id="nombre" name="nombre" defaultValue={nombre} required />
          </div>
          <div className="campo">
            <label htmlFor="telefonoDueno">WhatsApp de la cancha</label>
            <input id="telefonoDueno" name="telefonoDueno" type="tel" defaultValue={telefonoDueno} placeholder="549 2804 123456" />
            <span className="suave">Con código de país, sin el 0 ni el 15.</span>
          </div>
        </div>
      </fieldset>

      <fieldset className="tarjeta pila">
        <legend className="etiqueta">Precios y plazos</legend>
        <div className="grilla-2">
          <Numero id="precio" etiqueta="Precio del turno ($)" valor={config.precio} />
          <Numero id="sena" etiqueta="Seña ($)" valor={config.sena} />
          <Numero id="ventanaCancelacionHoras" etiqueta="Cancelación sin perder la seña (horas antes)" valor={config.ventanaCancelacionHoras} />
          <Numero id="plazoPagoMin" etiqueta="Plazo para confirmar una solicitud (minutos)" valor={config.plazoPagoMin} min={5} />
          <Numero id="limiteHoraFijaHoras" etiqueta="Hora fija: confirmar cada fecha hasta (horas antes)" valor={config.limiteHoraFijaHoras} />
          <Numero id="maxPendientesPorDispositivo" etiqueta="Máximo de solicitudes pendientes por dispositivo" valor={config.maxPendientesPorDispositivo} min={1} />
        </div>
      </fieldset>

      <fieldset className="tarjeta pila">
        <legend className="etiqueta">Turnos y horarios</legend>
        <div className="grilla-2">
          <Numero id="duracionMin" etiqueta="Duración del turno (minutos)" valor={config.duracionMin} min={15} />
          <Numero id="desfaseInicioMin" etiqueta="Inicio de turnos (minutos después de la hora)" valor={config.desfaseInicioMin} ayuda="0 = en punto; 30 = y media." />
        </div>
        <div className="tabla-env">
          <table>
            <thead>
              <tr>
                <th>Día</th>
                <th>Abre</th>
                <th>Desde</th>
                <th>Hasta</th>
              </tr>
            </thead>
            <tbody>
              {ORDEN_DIAS.map((i) => {
                const h = config.horarios[i]!;
                return (
                  <tr key={i}>
                    <td>{nombreDia(i)}</td>
                    <td>
                      <input type="checkbox" name={`abierto_${i}`} defaultChecked={h.abierto} aria-label={`Abre el ${nombreDia(i)}`} />
                    </td>
                    <td>
                      <input type="time" name={`desde_${i}`} defaultValue={hhmm(h.desde)} aria-label={`Desde, ${nombreDia(i)}`} />
                    </td>
                    <td>
                      <input name={`hasta_${i}`} defaultValue={hhmm(h.hasta)} pattern="([01]\d|2[0-3]):[0-5]\d|24:00" aria-label={`Hasta, ${nombreDia(i)}`} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="campo">
          <label htmlFor="cerrados">Días cerrados, feriados o suspendidos</label>
          <textarea
            id="cerrados"
            name="cerrados"
            rows={4}
            defaultValue={config.cerrados.map((c) => `${c.fecha} ${c.motivo}`).join('\n')}
            placeholder="2026-12-25 Navidad"
          />
          <span className="suave">Una fecha por línea, en formato AAAA-MM-DD seguida del motivo.</span>
        </div>
      </fieldset>

      <BotonEnviar className="boton" pendiente="Guardando…">Guardar configuración</BotonEnviar>
    </Formulario>
  );
}
