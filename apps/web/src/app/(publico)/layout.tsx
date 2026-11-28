import Link from 'next/link';
import { deps } from '@/infra/contexto';
import { obtenerCancha } from '@/modulos/canchas/servicio';

export default async function LayoutPublico({ children }: { children: React.ReactNode }) {
  const cancha = await obtenerCancha(deps);
  return (
    <>
      <header className="encabezado">
        <div className="contenedor">
          <Link href="/" className="marca">
            ⚽ {cancha.nombre}
          </Link>
          <nav className="nav" aria-label="Principal">
            <Link href="/">Reservar</Link>
            <Link href="/hora-fija">Hora fija</Link>
            <Link href="/cancelar">Cancelar</Link>
          </nav>
        </div>
      </header>
      <main className="contenedor">{children}</main>
    </>
  );
}
