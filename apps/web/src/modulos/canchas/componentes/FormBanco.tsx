'use client';
import type { DatosBancarios } from '@futbol5/dominio';
import { useActionState } from 'react';
import { BotonEnviar } from '@/ui/BotonEnviar';
import { Formulario } from '@/ui/Formulario';
import { Mensaje } from '@/ui/Mensaje';
import { guardarBancoAccion } from '../acciones';

/** RF-29, D48: requiere reingresar la contraseña. */
export function FormBanco({ actuales }: { actuales: DatosBancarios | null }) {
  const [resultado, accion] = useActionState(guardarBancoAccion, null);
  return (
    <Formulario accion={accion} className="tarjeta pila">
      <h2>Datos bancarios</h2>
      <p className="suave">Se muestran al cliente solo después de enviar su solicitud.</p>
      <Mensaje resultado={resultado} />
      <div className="grilla-2">
        <div className="campo">
          <label htmlFor="alias">Alias</label>
          <input id="alias" name="alias" defaultValue={actuales?.alias} required />
        </div>
        <div className="campo">
          <label htmlFor="cbu">CBU o CVU</label>
          <input id="cbu" name="cbu" defaultValue={actuales?.cbu} inputMode="numeric" required pattern="\d{22}" />
        </div>
        <div className="campo">
          <label htmlFor="banco">Banco</label>
          <input id="banco" name="banco" defaultValue={actuales?.banco} required />
        </div>
        <div className="campo">
          <label htmlFor="titular">Titular</label>
          <input id="titular" name="titular" defaultValue={actuales?.titular} required />
        </div>
      </div>
      <div className="campo">
        <label htmlFor="contrasena-banco">Su contraseña, para confirmar el cambio</label>
        <input id="contrasena-banco" name="contrasena" type="password" required autoComplete="current-password" />
      </div>
      <BotonEnviar className="boton" pendiente="Guardando…">Guardar datos bancarios</BotonEnviar>
    </Formulario>
  );
}
