import { aHoraAR, fechaLarga, fechasReservables } from '@futbol5/dominio';
import { deps } from '@/infra/contexto';
import { GrillaTurnos } from '@/modulos/reservas/componentes/GrillaTurnos';
import { SelectorFechas } from '@/modulos/reservas/componentes/SelectorFechas';
import { turnosDelDia } from '@/modulos/reservas/servicio';
import { capitalizar, pesos } from '@/ui/formato';

export default async function Disponibilidad({ searchParams }: { searchParams: Promise<{ fecha?: string }> }) {
  const ahora = deps.ahora();
  const fechas = fechasReservables(ahora);
  const pedida = (await searchParams).fecha;
  const fecha = pedida && fechas.includes(pedida) ? pedida : aHoraAR(ahora).fecha;
  const { cancha, turnos } = await turnosDelDia(deps, fecha);

  return (
    <>
      <section className="tarjeta">
        <h1>Reserve su turno</h1>
        <p className="suave">
          Turno de {cancha.config.duracionMin} minutos: <strong>{pesos(cancha.config.precio)}</strong>. Seña para
          reservar: <strong>{pesos(cancha.config.sena)}</strong>.
        </p>
        <SelectorFechas fechas={fechas} actual={fecha} ruta="/" />
      </section>
      <section className="tarjeta" aria-labelledby="titulo-turnos">
        <h2 id="titulo-turnos">
          {capitalizar(fechaLarga(fecha))}
        </h2>
        <GrillaTurnos turnos={turnos} />
      </section>
    </>
  );
}
