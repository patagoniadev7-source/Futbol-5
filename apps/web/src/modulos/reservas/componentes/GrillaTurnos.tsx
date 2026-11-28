import { hhmm } from '@futbol5/dominio';
import Link from 'next/link';
import type { Turno } from '../servicio';

const LEYENDA = { libre: 'Libre', pendiente: 'Reservado', ocupado: 'Ocupado', pasado: 'Pasado' } as const;

/** RF-01: vista pública. No muestra datos de otros clientes. */
export function GrillaTurnos({ turnos }: { turnos: Turno[] }) {
  if (!turnos.length) return <p className="suave">No hay turnos disponibles ese día.</p>;
  return (
    <ul className="turnos" role="list">
      {turnos.map((t) => {
        const contenido = (
          <>
            {hhmm(t.inicio)}
            <small>{LEYENDA[t.estado]}</small>
          </>
        );
        return (
          <li key={t.inicio} style={{ display: 'contents' }}>
            {t.estado === 'libre' ? (
              <Link className="turno libre" href={`/reservar?fecha=${t.fecha}&inicio=${t.inicio}`}>
                {contenido}
              </Link>
            ) : (
              <span className={`turno ${t.estado}`} aria-disabled="true">
                {contenido}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
