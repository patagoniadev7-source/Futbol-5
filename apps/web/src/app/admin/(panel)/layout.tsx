import Link from 'next/link';
import { deps } from '@/infra/contexto';
import { requerirDueno } from '@/infra/web/cookies';
import { ultimas } from '@/modulos/auditoria/repositorio';
import { salirAccion } from '@/modulos/dueno/acciones';
import { obtenerCancha } from '@/modulos/canchas/servicio';

export const metadata = { robots: { index: false } };

const SIETE_DIAS = 7 * 24 * 3_600_000;

export default async function LayoutPanel({ children }: { children: React.ReactNode }) {
  await requerirDueno();
  const [cancha, actividad] = await Promise.all([obtenerCancha(deps), ultimas(deps.db, 50)]);
  // D48: aviso visible si cambiaron los datos bancarios en los últimos 7 días.
  const cambioBancario = actividad.find((a) => a.sensible && deps.ahora() - a.en.getTime() < SIETE_DIAS);

  return (
    <>
      <header className="encabezado">
        <div className="contenedor">
          <Link href="/admin" className="marca">
            ⚽ {cancha.nombre} · Panel
          </Link>
          <nav className="nav" aria-label="Panel">
            <Link href="/admin">Solicitudes</Link>
            <Link href="/admin/agenda">Agenda</Link>
            <Link href="/admin/horas-fijas">Horas fijas</Link>
            <Link href="/admin/bloqueos">Bloqueos</Link>
            <Link href="/admin/configuracion">Configuración</Link>
            <Link href="/admin/actividad">Actividad</Link>
            <form action={salirAccion}>
              <button className="boton chico secundario" style={{ color: 'inherit', borderColor: 'currentColor' }}>
                Salir
              </button>
            </form>
          </nav>
        </div>
      </header>
      <main className="contenedor">
        {cambioBancario && (
          <div className="alerta aviso" role="status">
            ⚠️ {cambioBancario.accion} el {cambioBancario.en.toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires' })}.
            Si no fue usted, cambie su contraseña y revise los datos de inmediato.
          </div>
        )}
        {children}
      </main>
    </>
  );
}
