import { aHoraAR, fechaLarga, hhmm, montoAPagar, sumarDias, type Reserva } from '@futbol5/dominio';
import Link from 'next/link';
import { deps } from '@/infra/contexto';
import { AccionesReserva } from '@/modulos/reservas/componentes/AccionesReserva';
import { resumenPanel } from '@/modulos/reservas/servicio';
import { enlaceWhatsapp, mensajeConfirmacion, mensajeRecordatorioPago } from '@/modulos/whatsapp/enlaces';
import { CuentaRegresiva } from '@/ui/CuentaRegresiva';
import { capitalizar, pesos } from '@/ui/formato';

export const metadata = { title: 'Solicitudes' };

const MONTO = { sena: 'seña', total: 'total', completo_al_llegar: 'total al llegar' } as const;

function Encabezado({ r }: { r: Reserva }) {
  return (
    <div className="fila entre">
      <strong>
        {capitalizar(fechaLarga(r.fecha))} · {hhmm(r.inicio)}
      </strong>
      <span className="suave">Código {r.codigo}</span>
    </div>
  );
}

function Contacto({ r, cancha, mensaje }: { r: Reserva; cancha: string; mensaje: 'confirmacion' | 'pago' }) {
  if (!r.telefono) return <span className="suave">{r.nombre} (sin teléfono)</span>;
  const texto = mensaje === 'pago' ? mensajeRecordatorioPago(r, cancha) : mensajeConfirmacion(r, cancha);
  return (
    <div className="fila">
      <span>
        {r.nombre} · <a href={`tel:${r.telefono}`}>{r.telefono}</a>
      </span>
      <a className="boton chico whatsapp" href={enlaceWhatsapp(r.telefono, texto)} target="_blank" rel="noopener noreferrer">
        WhatsApp
      </a>
    </div>
  );
}

export default async function Panel() {
  const hoy = aHoraAR(deps.ahora()).fecha;
  const { cancha, pendientes, proximas, avisos } = await resumenPanel(deps, hoy, sumarDias(hoy, 7));

  return (
    <div className="pila">
      <section className="tarjeta" aria-labelledby="t-pendientes">
        <h1 id="t-pendientes">Solicitudes pendientes ({pendientes.length})</h1>
        {!pendientes.length ? (
          <p className="suave">No hay solicitudes por confirmar.</p>
        ) : (
          <ul className="lista">
            {pendientes.map((r) => (
              <li key={r.id} className="item">
                <Encabezado r={r} />
                <div className="fila entre">
                  <span>
                    {r.medio === 'transferencia' ? 'Transferencia' : 'Efectivo'} · {MONTO[r.monto]} {pesos(montoAPagar(r))}
                  </span>
                  {r.venceEn !== null && (
                    <span>
                      {r.ultimoMomento ? 'Se confirma sola en ' : 'Se libera en '}
                      <CuentaRegresiva hasta={r.venceEn} />
                    </span>
                  )}
                </div>
                {r.serieId && <span className="etiqueta-estado">Hora fija · seña semanal</span>}
                <Contacto r={r} cancha={cancha.nombre} mensaje="pago" />
                <div className="fila entre">
                  <AccionesReserva id={r.id} operaciones={['confirmar', 'rechazar']} />
                  {r.telefono && (
                    <Link className="suave" href={`/admin/bloqueos?telefono=${r.telefono}`}>
                      Bloquear teléfono
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {avisos.length > 0 && (
        <section className="tarjeta" aria-labelledby="t-avisos">
          <h2 id="t-avisos">Devoluciones o reprogramaciones por resolver</h2>
          <ul className="lista">
            {avisos.map((r) => (
              <li key={r.id} className="item">
                <Encabezado r={r} />
                <span>
                  {r.estado === 'cancelada_dueno' ? 'Cancelada por la cancha' : 'Cancelada por el cliente a tiempo'}. Pagó{' '}
                  {MONTO[r.monto]} ({pesos(montoAPagar(r))}).
                </span>
                <Contacto r={r} cancha={cancha.nombre} mensaje="confirmacion" />
                <AccionesReserva id={r.id} operaciones={['resolverAviso']} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="tarjeta" aria-labelledby="t-proximas">
        <h2 id="t-proximas">Próximos 7 días ({proximas.length} confirmadas)</h2>
        {!proximas.length ? (
          <p className="suave">No hay reservas confirmadas.</p>
        ) : (
          <ul className="lista">
            {proximas.map((r) => (
              <li key={r.id} className="item">
                <Encabezado r={r} />
                <Contacto r={r} cancha={cancha.nombre} mensaje="confirmacion" />
                <AccionesReserva id={r.id} operaciones={['darDeBaja']} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
