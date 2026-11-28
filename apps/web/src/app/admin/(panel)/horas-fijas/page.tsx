import { fechaCorta, hhmm, inicioMs, nombreDia } from '@futbol5/dominio';
import { deps } from '@/infra/contexto';
import { obtenerCancha } from '@/modulos/canchas/servicio';
import { AccionesSerie } from '@/modulos/hora-fija/componentes/AccionesSerie';
import { paraPanel } from '@/modulos/hora-fija/servicio';
import { enlaceWhatsapp } from '@/modulos/whatsapp/enlaces';
import { capitalizar, nombreEstado } from '@/ui/formato';

export const metadata = { title: 'Horas fijas' };

const MOTIVO = { ocupada: 'ya reservada', cerrada: 'cerrado', pasada: 'ya pasó' } as const;

/** RF-33, RF-34 */
export default async function HorasFijas({ searchParams }: { searchParams: Promise<{ aviso?: string }> }) {
  const { aviso } = await searchParams;
  const [{ solicitadas, vigentes }, cancha] = await Promise.all([paraPanel(deps), obtenerCancha(deps)]);
  const ahora = deps.ahora();
  return (
    <div className="pila">
      {aviso && (
        <div className="alerta exito" role="status">
          {aviso.slice(0, 200)}
        </div>
      )}
      <section className="tarjeta">
        <h1>Solicitudes de hora fija ({solicitadas.length})</h1>
        {!solicitadas.length ? (
          <p className="suave">No hay solicitudes por revisar.</p>
        ) : (
          <ul className="lista">
            {solicitadas.map((s) => (
              <li key={s.id} className="item">
                <div className="fila entre">
                  <strong>
                    {capitalizar(nombreDia(s.diaSemana))} {hhmm(s.inicio)}
                  </strong>
                  <span className="suave">
                    {s.serieAnteriorId ? 'Renovación · ' : ''}del {fechaCorta(s.fechas[0]!)} al {fechaCorta(s.fechas.at(-1)!)}
                  </span>
                </div>
                <span>
                  {s.nombre} · <a href={`tel:${s.telefono}`}>{s.telefono}</a>
                </span>
                <AccionesSerie id={s.id} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="tarjeta">
        <h2>Horas fijas vigentes ({vigentes.length})</h2>
        {!vigentes.length ? (
          <p className="suave">No hay horas fijas vigentes.</p>
        ) : (
          <ul className="lista">
            {vigentes.map(({ serie, reservas }) => {
              const proxima = reservas.find((r) => r.estado === 'pendiente' && inicioMs(r) > ahora);
              const mensaje = proxima
                ? `Hola ${serie.nombre}, te recordamos la seña de tu hora fija del ${fechaCorta(proxima.fecha)} a las ${hhmm(serie.inicio)} en ${cancha.nombre}. Código: ${serie.codigo}.`
                : `Hola ${serie.nombre}, te escribimos de ${cancha.nombre} por tu hora fija (código ${serie.codigo}).`;
              return (
                <li key={serie.id} className="item">
                  <div className="fila entre">
                    <strong>
                      {capitalizar(nombreDia(serie.diaSemana))} {hhmm(serie.inicio)} · {serie.nombre}
                    </strong>
                    <span className="suave">Código {serie.codigo}</span>
                  </div>
                  <div className="fila">
                    {reservas.map((r) => (
                      <span key={r.id} className={`etiqueta-estado ${r.estado}`} title={nombreEstado(r.estado)}>
                        {fechaCorta(r.fecha)} · {nombreEstado(r.estado)}
                      </span>
                    ))}
                    {serie.omitidas.map((o) => (
                      <span key={o.fecha} className="etiqueta-estado">
                        {fechaCorta(o.fecha)} · omitida ({MOTIVO[o.motivo]})
                      </span>
                    ))}
                  </div>
                  <div>
                    <a className="boton chico whatsapp" href={enlaceWhatsapp(serie.telefono, mensaje)} target="_blank" rel="noopener noreferrer">
                      {proxima ? 'Recordar seña por WhatsApp' : 'WhatsApp'}
                    </a>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <p className="suave">La seña de cada semana se confirma desde Solicitudes, como cualquier reserva.</p>
      </section>
    </div>
  );
}
