'use client';
import { useActionState } from 'react';
import { BotonEnviar } from '@/ui/BotonEnviar';
import { Formulario } from '@/ui/Formulario';
import { Mensaje } from '@/ui/Mensaje';
import { operarReservaAccion } from '../acciones-dueno';

type Operacion = 'confirmar' | 'rechazar' | 'darDeBaja' | 'resolverAviso';

const ETIQUETAS: Record<Operacion, { texto: string; clase: string }> = {
  confirmar: { texto: 'Confirmar', clase: 'boton chico' },
  rechazar: { texto: 'Rechazar', clase: 'boton chico secundario' },
  darDeBaja: { texto: 'Dar de baja', clase: 'boton chico peligro' },
  resolverAviso: { texto: 'Marcar resuelto', clase: 'boton chico secundario' },
};

/** Botones de acción del dueño sobre una reserva (RF-24, RF-30). */
export function AccionesReserva({ id, operaciones }: { id: string; operaciones: Operacion[] }) {
  const [resultado, accion] = useActionState(operarReservaAccion, null);
  return (
    <Formulario accion={accion} className="pila">
      <input type="hidden" name="id" value={id} />
      <div className="fila">
        {operaciones.map((op) => (
          <BotonEnviar key={op} name="operacion" value={op} className={ETIQUETAS[op].clase} pendiente="…">
            {ETIQUETAS[op].texto}
          </BotonEnviar>
        ))}
      </div>
      {resultado && !resultado.ok && <Mensaje resultado={resultado} />}
    </Formulario>
  );
}
