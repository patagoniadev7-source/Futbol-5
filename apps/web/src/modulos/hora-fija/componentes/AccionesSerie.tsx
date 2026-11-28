'use client';
import { useActionState } from 'react';
import { BotonEnviar } from '@/ui/BotonEnviar';
import { Formulario } from '@/ui/Formulario';
import { Mensaje } from '@/ui/Mensaje';
import { resolverHoraFijaAccion } from '../acciones-dueno';

export function AccionesSerie({ id }: { id: string }) {
  const [resultado, accion] = useActionState(resolverHoraFijaAccion, null);
  return (
    <Formulario accion={accion} className="pila">
      <input type="hidden" name="id" value={id} />
      <div className="fila">
        <BotonEnviar name="operacion" value="aprobar" className="boton chico" pendiente="…">
          Aprobar
        </BotonEnviar>
        <BotonEnviar name="operacion" value="rechazar" className="boton chico secundario" pendiente="…">
          Rechazar
        </BotonEnviar>
      </div>
      <Mensaje resultado={resultado} />
    </Formulario>
  );
}
