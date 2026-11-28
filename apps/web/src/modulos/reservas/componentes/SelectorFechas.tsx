import { diaSemana, nombreDiaCorto, type Fecha } from '@futbol5/dominio';
import Link from 'next/link';

interface Props {
  fechas: readonly Fecha[];
  actual: Fecha;
  ruta: string;
}

export function SelectorFechas({ fechas, actual, ruta }: Props) {
  return (
    <nav className="fechas" aria-label="Elegir fecha">
      {fechas.map((f) => {
        const [, m, d] = f.split('-');
        return (
          <Link key={f} href={`${ruta}?fecha=${f}`} className="fecha" aria-current={f === actual ? 'date' : undefined} scroll={false}>
            <span>{nombreDiaCorto(diaSemana(f))}</span>
            <strong>{Number(d)}</strong>
            <span>{Number(m)}</span>
          </Link>
        );
      })}
    </nav>
  );
}
