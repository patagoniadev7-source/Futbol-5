'use client';
import { useActionState } from 'react';
import { BotonEnviar } from '@/ui/BotonEnviar';
import { Formulario } from '@/ui/Formulario';
import { Mensaje } from '@/ui/Mensaje';
import { bloquearAccion, desbloquearAccion } from '../acciones';

/** RF-36 */
export function FormBloqueo({ telefonoInicial = '' }: { telefonoInicial?: string }) {
  const [resultado, accion] = useActionState(bloquearAccion, null);
  return (
    <Formulario accion={accion} className="pila">
      <Mensaje resultado={resultado} />
      <div className="grilla-2">
        <div className="campo">
          <label htmlFor="b-telefono">Teléfono</label>
          <input id="b-telefono" name="telefono" type="tel" inputMode="tel" required defaultValue={telefonoInicial} />
        </div>
        <div className="campo">
          <label htmlFor="b-motivo">Motivo</label>
          <input id="b-motivo" name="motivo" maxLength={200} placeholder="Ej.: no se presentó dos veces" />
        </div>
      </div>
      <p className="suave">
        El teléfono no podrá pedir turnos ni horas fijas. Sus reservas actuales no cambian: revíselas y decida cada una.
      </p>
      <div>
        <BotonEnviar className="boton peligro" pendiente="Bloqueando…">
          Bloquear teléfono
        </BotonEnviar>
      </div>
    </Formulario>
  );
}

export function BotonDesbloquear({ telefono }: { telefono: string }) {
  const [resultado, accion] = useActionState(desbloquearAccion, null);
  return (
    <Formulario accion={accion}>
      <input type="hidden" name="telefono" value={telefono} />
      <BotonEnviar className="boton chico secundario" pendiente="…">
        Desbloquear
      </BotonEnviar>
      {resultado && !resultado.ok && <Mensaje resultado={resultado} />}
    </Formulario>
  );
}
