'use client';
import { useActionState, useState } from 'react';
import { BotonEnviar } from '@/ui/BotonEnviar';
import { Captcha } from '@/ui/Captcha';
import { Formulario } from '@/ui/Formulario';
import { Mensaje } from '@/ui/Mensaje';
import { pesos } from '@/ui/formato';
import { solicitarTurnoAccion } from '../acciones-cliente';

interface Props {
  fecha: string;
  inicio: number;
  precio: number;
  sena: number;
  ultimoMomento: boolean;
  /** Clave pública de Turnstile; sin ella no se muestra el CAPTCHA. */
  captcha?: string | undefined;
}

/** RF-03, RF-05, RF-09 */
export function FormSolicitud({ fecha, inicio, precio, sena, ultimoMomento, captcha }: Props) {
  const [resultado, accion] = useActionState(solicitarTurnoAccion, null);
  const [medio, setMedio] = useState<'transferencia' | 'efectivo'>('transferencia');
  return (
    <Formulario accion={accion} className="pila">
      <input type="hidden" name="fecha" value={fecha} />
      <input type="hidden" name="inicio" value={inicio} />
      <Mensaje resultado={resultado} />
      <div className="campo">
        <label htmlFor="nombre">Nombre</label>
        <input id="nombre" name="nombre" required minLength={2} maxLength={80} autoComplete="name" />
      </div>
      <div className="campo">
        <label htmlFor="telefono">Teléfono (con código de área)</label>
        <input id="telefono" name="telefono" type="tel" required inputMode="tel" autoComplete="tel" placeholder="2804 123456" />
      </div>
      {ultimoMomento ? (
        <div className="alerta aviso">
          El turno empieza pronto: no hace falta seña. Se abona el total ({pesos(precio)}) al llegar a la cancha.
        </div>
      ) : (
        <>
          <fieldset className="opciones" style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className="etiqueta">Medio de pago</legend>
            <label className="opcion">
              <input type="radio" name="medio" value="transferencia" checked={medio === 'transferencia'} onChange={() => setMedio('transferencia')} />
              Transferencia
            </label>
            <label className="opcion">
              <input type="radio" name="medio" value="efectivo" checked={medio === 'efectivo'} onChange={() => setMedio('efectivo')} />
              Efectivo
            </label>
          </fieldset>
          {medio === 'transferencia' ? (
            <fieldset className="opciones" style={{ border: 0, padding: 0, margin: 0 }}>
              <legend className="etiqueta">¿Cuánto va a transferir?</legend>
              <label className="opcion">
                <input type="radio" name="monto" value="sena" defaultChecked /> Seña: {pesos(sena)}
              </label>
              <label className="opcion">
                <input type="radio" name="monto" value="total" /> Total: {pesos(precio)}
              </label>
            </fieldset>
          ) : (
            <p className="suave">Coordine el pago en efectivo con la cancha por WhatsApp. La cancha debe confirmar la reserva.</p>
          )}
        </>
      )}
      {captcha && <Captcha sitekey={captcha} reinicio={resultado} />}
      <BotonEnviar className="boton ancho">Solicitar turno</BotonEnviar>
    </Formulario>
  );
}
