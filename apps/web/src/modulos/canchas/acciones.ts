'use server';
import { ErrorRegla, esFechaValida, parseHHMM, type Configuracion, type DiaCerrado, type HorarioDia } from '@futbol5/dominio';
import { revalidatePath } from 'next/cache';
import { deps } from '@/infra/contexto';
import { requerirDueno } from '@/infra/web/cookies';
import { ejecutar, entero, texto, type ResultadoAccion } from '@/infra/web/acciones';
import { guardarConfiguracion, guardarDatosBancarios, obtenerCancha } from './servicio';

function hora(txt: string): number {
  if (txt === '24:00') return 1440;
  try {
    return parseHHMM(txt);
  } catch {
    throw new ErrorRegla('datos_invalidos', `Hora inválida: ${txt}`);
  }
}

/** Una línea por fecha: "2026-12-25 Navidad". */
function leerCerrados(txt: string): DiaCerrado[] {
  return txt
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const [fecha = '', ...motivo] = l.split(/\s+/);
      if (!esFechaValida(fecha)) throw new ErrorRegla('datos_invalidos', `Fecha inválida en días cerrados: "${l}". Use AAAA-MM-DD.`);
      return { fecha, motivo: motivo.join(' ') || 'Cerrado' };
    });
}

/** RF-26, RF-27, RF-28 */
export async function guardarConfiguracionAccion(_previo: unknown, f: FormData): Promise<ResultadoAccion> {
  await requerirDueno();
  const resultado = await ejecutar(async () => {
    const actual = await obtenerCancha(deps);
    const horarios = Array.from({ length: 7 }, (_, i): HorarioDia => ({
      abierto: f.get(`abierto_${i}`) === 'on',
      desde: hora(texto(f, `desde_${i}`)),
      hasta: hora(texto(f, `hasta_${i}`)),
    })) as unknown as Configuracion['horarios'];
    const config: Configuracion = {
      ...actual.config,
      horarios,
      duracionMin: entero(f, 'duracionMin'),
      desfaseInicioMin: entero(f, 'desfaseInicioMin'),
      precio: entero(f, 'precio'),
      sena: entero(f, 'sena'),
      ventanaCancelacionHoras: entero(f, 'ventanaCancelacionHoras'),
      plazoPagoMin: entero(f, 'plazoPagoMin'),
      limiteHoraFijaHoras: entero(f, 'limiteHoraFijaHoras'),
      maxPendientesPorDispositivo: entero(f, 'maxPendientesPorDispositivo'),
      cerrados: leerCerrados(texto(f, 'cerrados')),
    };
    await guardarConfiguracion(
      deps,
      { nombre: texto(f, 'nombre'), telefonoDueno: texto(f, 'telefonoDueno'), config },
      'Actualizó la configuración de la cancha',
    );
  }, 'Configuración guardada. Los cambios no afectan las reservas ya hechas.');
  revalidatePath('/', 'layout');
  return resultado;
}

/** RF-29, D48 */
export async function guardarBancoAccion(_previo: unknown, f: FormData): Promise<ResultadoAccion> {
  const duenoId = await requerirDueno();
  const resultado = await ejecutar(
    () =>
      guardarDatosBancarios(
        deps,
        duenoId,
        { alias: texto(f, 'alias'), cbu: texto(f, 'cbu'), banco: texto(f, 'banco'), titular: texto(f, 'titular') },
        texto(f, 'contrasena'),
      ),
    'Datos bancarios actualizados. El cambio quedó registrado.',
  );
  revalidatePath('/admin', 'layout');
  return resultado;
}
