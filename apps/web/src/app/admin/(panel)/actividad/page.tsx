import { deps } from '@/infra/contexto';
import { ultimas } from '@/modulos/auditoria/repositorio';

export const metadata = { title: 'Actividad' };

/** RNF-06: registro de acciones del dueño. */
export default async function Actividad() {
  const filas = await ultimas(deps.db, 200);
  return (
    <section className="tarjeta">
      <h1>Actividad reciente</h1>
      {!filas.length ? (
        <p className="suave">Sin actividad registrada.</p>
      ) : (
        <ul className="lista">
          {filas.map((a) => (
            <li key={a.id} className="item" style={a.sensible ? { borderColor: 'var(--ambar-600)' } : undefined}>
              <span className="suave">{a.en.toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires' })}</span>
              <span>
                {a.sensible ? '⚠️ ' : ''}
                {a.accion}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
