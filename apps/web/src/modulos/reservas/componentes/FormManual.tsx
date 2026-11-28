'use client';
import { useActionState } from 'react';
import { BotonEnviar } from '@/ui/BotonEnviar';
import { Formulario } from '@/ui/Formulario';
import { Mensaje } from '@/ui/Mensaje';
import { crearManualAccion } from '../acciones-dueno';

/** RF-25 */
export function FormManual({ fecha, inicio }: { fecha: string; inicio: number }) {
  const [resultado, accion] = useActionState(crearManualAccion, null);
  if (resultado?.ok) return <Mensaje resultado={resultado} />;
  return (
    <Formulario accion={accion} className="pila">
      <input type="hidden" name="fecha" value={fecha} />
      <input type="hidden" name="inicio" value={inicio} />
      <Mensaje resultado={resultado} />
      <div className="grilla-2">
        <div className="campo">
          <label htmlFor="m-nombre">Nombre del cliente</label>
          <input id="m-nombre" name="nombre" required minLength={2} maxLength={80} />
        </div>
        <div className="campo">
          <label htmlFor="m-telefono">Teléfono (opcional)</label>
          <input id="m-telefono" name="telefono" type="tel" inputMode="tel" />
        </div>
      </div>
      <BotonEnviar className="boton">Cargar reserva confirmada</BotonEnviar>
    </Formulario>
  );
}
