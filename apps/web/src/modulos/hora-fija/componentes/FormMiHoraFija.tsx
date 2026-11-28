'use client';
import { fechaLarga } from '@futbol5/dominio';
import { useActionState } from 'react';
import { BotonEnviar } from '@/ui/BotonEnviar';
import { Formulario } from '@/ui/Formulario';
import { Mensaje } from '@/ui/Mensaje';
import { capitalizar, nombreEstado, pesos } from '@/ui/formato';
import { cancelarFechaAccion, consultarHoraFijaAccion, renovarAccion, type VistaSerie } from '../acciones-cliente';

function CancelarFecha({ vista, f }: { vista: VistaSerie; f: VistaSerie['fechas'][number] }) {
  const [resultado, accion] = useActionState(cancelarFechaAccion, null);
  if (resultado?.ok) return <Mensaje resultado={resultado} />;
  return (
    <Formulario accion={accion} className="pila">
      <input type="hidden" name="telefono" value={vista.telefono} />
      <input type="hidden" name="codigo" value={vista.codigo} />
      <input type="hidden" name="reservaId" value={f.id} />
      {!f.aTiempo && (
        <span className="suave">
          Faltan menos de {vista.ventanaHoras} h: si cancela, la seña de esta fecha ({pesos(vista.sena)}) queda para la cancha.
        </span>
      )}
      <Mensaje resultado={resultado} />
      <div>
        <BotonEnviar className="boton chico peligro" pendiente="Cancelando…">
          Cancelar esta fecha
        </BotonEnviar>
      </div>
    </Formulario>
  );
}

function Renovar({ vista }: { vista: VistaSerie }) {
  const [resultado, accion] = useActionState(renovarAccion, null);
  if (resultado?.ok)
    return (
      <div className="alerta exito" role="status">
        Renovación pedida del {resultado.datos.desde} al {resultado.datos.hasta}. Nuevo código: <strong>{resultado.datos.codigo}</strong>.
      </div>
    );
  return (
    <Formulario accion={accion} className="pila">
      <input type="hidden" name="telefono" value={vista.telefono} />
      <input type="hidden" name="codigo" value={vista.codigo} />
      <Mensaje resultado={resultado} />
      <BotonEnviar className="boton" pendiente="Pidiendo…">
        Renovar por un mes más
      </BotonEnviar>
    </Formulario>
  );
}

/** RF-13, RF-14 */
export function FormMiHoraFija() {
  const [consulta, consultar] = useActionState(consultarHoraFijaAccion, null);
  const vista = consulta?.ok ? consulta.datos : null;
  return (
    <div className="pila">
      <Formulario accion={consultar} className="pila">
        <Mensaje resultado={consulta && !consulta.ok ? consulta : null} />
        <div className="grilla-2">
          <div className="campo">
            <label htmlFor="telefono">Teléfono</label>
            <input id="telefono" name="telefono" type="tel" required inputMode="tel" autoComplete="tel" />
          </div>
          <div className="campo">
            <label htmlFor="codigo">Código de la hora fija</label>
            <input id="codigo" name="codigo" required maxLength={6} autoCapitalize="characters" style={{ textTransform: 'uppercase' }} />
          </div>
        </div>
        <BotonEnviar className="boton secundario" pendiente="Buscando…">
          {vista ? 'Actualizar' : 'Buscar'}
        </BotonEnviar>
      </Formulario>

      {vista && (
        <section className="tarjeta pila">
          <h2>{capitalizar(vista.descripcion)}</h2>
          {vista.estado === 'solicitada' && <p className="alerta aviso">La cancha todavía no aprobó esta hora fija.</p>}
          {vista.estado === 'rechazada' && <p className="alerta error">La cancha no aprobó esta hora fija.</p>}
          {vista.fechas.length > 0 && (
            <ul className="lista">
              {vista.fechas.map((f) => (
                <li key={f.id} className="item">
                  <div className="fila entre">
                    <strong>{capitalizar(fechaLarga(f.fecha))}</strong>
                    <span className={`etiqueta-estado ${f.estado}`}>{nombreEstado(f.estado)}</span>
                  </div>
                  {f.estado === 'pendiente' && <span className="suave">Falta confirmar la seña de esta semana.</span>}
                  {f.cancelable && <CancelarFecha vista={vista} f={f} />}
                </li>
              ))}
            </ul>
          )}
          {vista.renovacionPedida && <p className="suave">Ya pidió la renovación para el mes siguiente.</p>}
          {vista.puedeRenovar && <Renovar vista={vista} />}
        </section>
      )}
    </div>
  );
}
