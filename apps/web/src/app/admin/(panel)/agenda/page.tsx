import { aHoraAR, esFechaValida, fechaLarga, hhmm, sumarDias } from '@futbol5/dominio';
import Link from 'next/link';
import { deps } from '@/infra/contexto';
import { FormManual } from '@/modulos/reservas/componentes/FormManual';
import { SelectorFechas } from '@/modulos/reservas/componentes/SelectorFechas';
import { turnosDelDia } from '@/modulos/reservas/servicio';
import { capitalizar, nombreEstado } from '@/ui/formato';

export const metadata = { title: 'Agenda' };

/** RF-32 y RF-25: ocupación del día y carga manual en un horario libre. */
export default async function Agenda({ searchParams }: { searchParams: Promise<{ fecha?: string; inicio?: string }> }) {
  const hoy = aHoraAR(deps.ahora()).fecha;
  const { fecha: pedida, inicio } = await searchParams;
  const fecha = pedida && esFechaValida(pedida) ? pedida : hoy;
  const fechas = Array.from({ length: 31 }, (_, i) => sumarDias(hoy, i - 3));
  const { turnos } = await turnosDelDia(deps, fecha);
  const elegido = turnos.find((t) => t.inicio === Number(inicio) && t.estado === 'libre');

  return (
    <div className="pila">
      <section className="tarjeta">
        <h1>Agenda</h1>
        <SelectorFechas fechas={fechas} actual={fecha} ruta="/admin/agenda" />
      </section>
      {elegido && (
        <section className="tarjeta">
          <h2>
            Nueva reserva: <span>{capitalizar(fechaLarga(fecha))}</span>, {hhmm(elegido.inicio)}
          </h2>
          <FormManual fecha={fecha} inicio={elegido.inicio} />
        </section>
      )}
      <section className="tarjeta">
        <h2>{capitalizar(fechaLarga(fecha))}</h2>
        {!turnos.length ? (
          <p className="suave">La cancha está cerrada ese día.</p>
        ) : (
          <div className="tabla-env">
            <table>
              <thead>
                <tr>
                  <th>Hora</th>
                  <th>Estado</th>
                  <th>Cliente</th>
                  <th>
                    <span className="solo-lectores">Acción</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {turnos.map((t) => (
                  <tr key={t.inicio}>
                    <td>{hhmm(t.inicio)}</td>
                    <td>
                      {t.reserva ? (
                        <span className={`etiqueta-estado ${t.reserva.estado}`}>{nombreEstado(t.reserva.estado)}</span>
                      ) : (
                        <span className="suave">{t.estado === 'pasado' ? 'Pasado' : 'Libre'}</span>
                      )}
                    </td>
                    <td>{t.reserva ? `${t.reserva.nombre}${t.reserva.telefono ? ` · ${t.reserva.telefono}` : ''}` : ''}</td>
                    <td>
                      {t.estado === 'libre' && (
                        <Link className="boton chico secundario" href={`/admin/agenda?fecha=${fecha}&inicio=${t.inicio}`}>
                          Cargar
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
