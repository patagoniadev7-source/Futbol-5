'use client';
import { fechaLarga, hhmm } from '@futbol5/dominio';
import { useActionState } from 'react';
import { BotonEnviar } from '@/ui/BotonEnviar';
import { Formulario } from '@/ui/Formulario';
import { Mensaje } from '@/ui/Mensaje';
import { nombreEstado, pesos } from '@/ui/formato';
import { cancelarAccion, consultarCancelacionAccion } from '../acciones-cliente';

/** RF-10, RF-11: consulta y, si corresponde, cancelación con aviso previo de pérdida de seña. */
export function FormCancelar() {
  const [consulta, consultar] = useActionState(consultarCancelacionAccion, null);
  const [cancelacion, cancelar] = useActionState(cancelarAccion, null);

  if (cancelacion?.ok) return <Mensaje resultado={cancelacion} />;

  return (
    <div className="pila">
      <Formulario accion={consultar} className="pila">
        <Mensaje resultado={consulta && !consulta.ok ? consulta : null} />
        <div className="campo">
          <label htmlFor="telefono">Teléfono con el que reservó</label>
          <input id="telefono" name="telefono" type="tel" required inputMode="tel" autoComplete="tel" />
        </div>
        <div className="campo">
          <label htmlFor="codigo">Código de reserva</label>
          <input id="codigo" name="codigo" required maxLength={6} autoCapitalize="characters" style={{ textTransform: 'uppercase' }} />
        </div>
        <BotonEnviar className="boton secundario" pendiente="Buscando…">Buscar reserva</BotonEnviar>
      </Formulario>

      {consulta?.ok && (
        <div className="tarjeta">
          <h2>
            {fechaLarga(consulta.datos.reserva.fecha)}, {hhmm(consulta.datos.reserva.inicio)}
          </h2>
          <p>
            A nombre de {consulta.datos.reserva.nombre}. Estado: {nombreEstado(consulta.datos.reserva.estado)}.
          </p>
          {!consulta.datos.cancelable ? (
            <p className="suave">Esta reserva ya no se puede cancelar desde aquí. Comuníquese con la cancha.</p>
          ) : (
            <Formulario accion={cancelar} className="pila">
              <input type="hidden" name="telefono" value={consulta.datos.telefono} />
              <input type="hidden" name="codigo" value={consulta.datos.codigo} />
              {consulta.datos.aTiempo ? (
                <div className="alerta exito">Está dentro del plazo de cancelación.</div>
              ) : (
                <div className="alerta aviso">
                  Faltan menos de {consulta.datos.reserva.reglas.ventanaCancelacionHoras} horas para el turno. Si cancela ahora,
                  la seña ({pesos(consulta.datos.reserva.reglas.sena)}) queda para la cancha.
                </div>
              )}
              <Mensaje resultado={cancelacion} />
              <BotonEnviar className="boton peligro" pendiente="Cancelando…">
                Cancelar mi reserva
              </BotonEnviar>
            </Formulario>
          )}
        </div>
      )}
    </div>
  );
}
