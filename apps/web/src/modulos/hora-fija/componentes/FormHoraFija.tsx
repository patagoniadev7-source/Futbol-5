'use client';
import { hhmm, nombreDia } from '@futbol5/dominio';
import Link from 'next/link';
import { useActionState, useState } from 'react';
import { BotonEnviar } from '@/ui/BotonEnviar';
import { Captcha } from '@/ui/Captcha';
import { Formulario } from '@/ui/Formulario';
import { Mensaje } from '@/ui/Mensaje';
import { solicitarHoraFijaAccion } from '../acciones-cliente';

const ORDEN = [1, 2, 3, 4, 5, 6, 0];

/** RF-12. `horarios` indica los inicios posibles por día de la semana (0 = domingo). */
export function FormHoraFija({ horarios, captcha }: { horarios: Record<number, number[]>; captcha?: string | undefined }) {
  const [resultado, accion] = useActionState(solicitarHoraFijaAccion, null);
  const dias = ORDEN.filter((d) => horarios[d]?.length);
  const [dia, setDia] = useState(dias[0] ?? 1);

  if (resultado?.ok) {
    const s = resultado.datos;
    return (
      <div className="pila">
        <div className="alerta exito" role="status">
          Solicitud enviada: <strong>{s.descripcion}</strong>, del {s.desde} al {s.hasta}. La cancha la revisará y le avisará.
        </div>
        <p>
          Código de su hora fija: <strong className="grande">{s.codigo}</strong>
        </p>
        <p className="suave">
          Guárdelo: con él y su teléfono puede ver las fechas, cancelar una puntual y pedir la renovación.
        </p>
        <Link className="boton secundario" href="/hora-fija/mi-hora-fija">
          Ver mi hora fija
        </Link>
      </div>
    );
  }

  return (
    <Formulario accion={accion} className="pila">
      <Mensaje resultado={resultado} />
      <div className="grilla-2">
        <div className="campo">
          <label htmlFor="diaSemana">Día de la semana</label>
          <select id="diaSemana" name="diaSemana" value={dia} onChange={(e) => setDia(Number(e.target.value))}>
            {dias.map((d) => (
              <option key={d} value={d}>
                {nombreDia(d).charAt(0).toUpperCase() + nombreDia(d).slice(1)}
              </option>
            ))}
          </select>
        </div>
        <div className="campo">
          <label htmlFor="inicio">Horario</label>
          <select id="inicio" name="inicio" key={dia}>
            {(horarios[dia] ?? []).map((m) => (
              <option key={m} value={m}>
                {hhmm(m)}
              </option>
            ))}
          </select>
        </div>
        <div className="campo">
          <label htmlFor="hf-nombre">Nombre o equipo</label>
          <input id="hf-nombre" name="nombre" required minLength={2} maxLength={80} autoComplete="name" />
        </div>
        <div className="campo">
          <label htmlFor="hf-telefono">Teléfono (con código de área)</label>
          <input id="hf-telefono" name="telefono" type="tel" required inputMode="tel" autoComplete="tel" />
        </div>
      </div>
      {captcha && <Captcha sitekey={captcha} reinicio={resultado} />}
      <BotonEnviar className="boton ancho">Solicitar hora fija</BotonEnviar>
    </Formulario>
  );
}
