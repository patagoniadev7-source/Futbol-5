import { fechaCorta, hhmm } from '@futbol5/dominio';
import { deps } from '@/infra/contexto';
import { BotonDesbloquear, FormBloqueo } from '@/modulos/clientes/componentes/FormBloqueo';
import { listar } from '@/modulos/clientes/servicio';
import { AccionesReserva } from '@/modulos/reservas/componentes/AccionesReserva';
import { nombreEstado } from '@/ui/formato';

export const metadata = { title: 'Teléfonos bloqueados' };

/** RF-36 */
export default async function Bloqueos({ searchParams }: { searchParams: Promise<{ telefono?: string }> }) {
  const { telefono } = await searchParams;
  const bloqueados = await listar(deps);
  return (
    <div className="pila">
      <section className="tarjeta">
        <h1>Bloquear un teléfono</h1>
        <FormBloqueo telefonoInicial={telefono?.replace(/\D/g, '') ?? ''} />
      </section>
      <section className="tarjeta">
        <h2>Teléfonos bloqueados ({bloqueados.length})</h2>
        {!bloqueados.length ? (
          <p className="suave">No hay teléfonos bloqueados.</p>
        ) : (
          <ul className="lista">
            {bloqueados.map((b) => (
              <li key={b.telefono} className="item">
                <div className="fila entre">
                  <strong>{b.telefono}</strong>
                  <BotonDesbloquear telefono={b.telefono} />
                </div>
                <span className="suave">
                  {b.motivo} · desde el {new Date(b.en).toLocaleDateString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires' })}
                </span>
                {b.activas.map((r) => (
                  <div key={r.id} className="item">
                    <span>
                      Reserva activa: {fechaCorta(r.fecha)} {hhmm(r.inicio)} · {nombreEstado(r.estado)}
                    </span>
                    <AccionesReserva id={r.id} operaciones={r.estado === 'pendiente' ? ['rechazar'] : ['darDeBaja']} />
                  </div>
                ))}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
