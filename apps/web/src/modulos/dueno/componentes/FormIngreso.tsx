'use client';
import { useActionState } from 'react';
import { BotonEnviar } from '@/ui/BotonEnviar';
import { Formulario } from '@/ui/Formulario';
import { Mensaje } from '@/ui/Mensaje';
import { ingresarAccion } from '../acciones';

export function FormIngreso() {
  const [resultado, accion] = useActionState(ingresarAccion, null);
  return (
    <Formulario accion={accion} className="pila">
      <Mensaje resultado={resultado} />
      <div className="campo">
        <label htmlFor="usuario">Usuario</label>
        <input id="usuario" name="usuario" required autoComplete="username" autoCapitalize="none" />
      </div>
      <div className="campo">
        <label htmlFor="contrasena">Contraseña</label>
        <input id="contrasena" name="contrasena" type="password" required autoComplete="current-password" />
      </div>
      <BotonEnviar className="boton ancho" pendiente="Ingresando…">Ingresar</BotonEnviar>
    </Formulario>
  );
}
