import { fechaLarga, hhmm, montoAPagar } from '@futbol5/dominio';
import { notFound } from 'next/navigation';
import { deps } from '@/infra/contexto';
import { dispositivoIdActual } from '@/infra/web/cookies';
import { obtenerCancha } from '@/modulos/canchas/servicio';
import { obtenerDatosBancarios } from '@/modulos/canchas/repositorio';
import { obtener } from '@/modulos/reservas/repositorio';
import { enlaceWhatsapp, mensajeClienteADueno } from '@/modulos/whatsapp/enlaces';
import { CuentaRegresiva } from '@/ui/CuentaRegresiva';
import { capitalizar, nombreEstado, pesos } from '@/ui/formato';

export const metadata = { title: 'Solicitud enviada', robots: { index: false } };

const UUID = /^[0-9a-f-]{36}$/i;

/**
 * RF-07, RF-08. Solo la ve el dispositivo que hizo la solicitud: los datos bancarios
 * nunca se muestran en páginas públicas (D55).
 */
export default async function Solicitud({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const dispositivo = await dispositivoIdActual();
  const r = UUID.test(id) ? await obtener(deps.db, id) : null;
  if (!r || !dispositivo || r.dispositivoId !== dispositivo) notFound();

  const cancha = await obtenerCancha(deps);
  const banco = r.medio === 'transferencia' ? await obtenerDatosBancarios(deps.db, cancha.id) : null;
  const activa = r.estado === 'pendiente' || r.estado === 'confirmada';

  return (
    <div className="pila">
      <section className="tarjeta">
        <p className="suave">Estado: {nombreEstado(r.estado)}</p>
        <h1>
          {capitalizar(fechaLarga(r.fecha))}, {hhmm(r.inicio)}
        </h1>
        <p>
          Código de reserva: <strong className="grande">{r.codigo}</strong>
        </p>
        <p className="suave">Guarde este código: lo necesita para cancelar.</p>
      </section>

      {r.estado === 'pendiente' && r.venceEn !== null && (
        <section className="tarjeta">
          {r.ultimoMomento ? (
            <p>Abona el total ({pesos(r.reglas.precio)}) al llegar a la cancha. Avise por WhatsApp que va en camino.</p>
          ) : (
            <>
              <p>
                La cancha debe confirmar su reserva en <CuentaRegresiva hasta={r.venceEn} />. Si no, el horario se libera.
              </p>
              {r.medio === 'transferencia' ? (
                banco ? (
                  <div className="pila">
                    <p>
                      Transfiera <strong>{pesos(montoAPagar(r))}</strong> a:
                    </p>
                    <dl className="grilla-2" style={{ margin: 0 }}>
                      <div><dt className="suave">Alias</dt><dd style={{ margin: 0 }}><strong>{banco.alias}</strong></dd></div>
                      <div><dt className="suave">CBU/CVU</dt><dd style={{ margin: 0, wordBreak: 'break-all' }}>{banco.cbu}</dd></div>
                      <div><dt className="suave">Banco</dt><dd style={{ margin: 0 }}>{banco.banco}</dd></div>
                      <div><dt className="suave">Titular</dt><dd style={{ margin: 0 }}>{banco.titular}</dd></div>
                    </dl>
                  </div>
                ) : (
                  <p className="alerta aviso">La cancha aún no cargó sus datos bancarios. Consulte por WhatsApp.</p>
                )
              ) : (
                <p>Coordine el pago en efectivo con la cancha ({pesos(montoAPagar(r))}).</p>
              )}
            </>
          )}
        </section>
      )}

      {activa && cancha.telefonoDueno && (
        <a className="boton whatsapp ancho" href={enlaceWhatsapp(cancha.telefonoDueno, mensajeClienteADueno(r))} target="_blank" rel="noopener noreferrer">
          Enviar comprobante por WhatsApp
        </a>
      )}
    </div>
  );
}
