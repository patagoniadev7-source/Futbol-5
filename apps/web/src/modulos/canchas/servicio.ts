import { ErrorRegla, validarConfiguracion, type Configuracion, type DatosBancarios } from '@futbol5/dominio';
import type { Deps } from '@/infra/db/tipos';
import { registrar } from '@/modulos/auditoria/repositorio';
import { verificarContrasenaDueno } from '@/modulos/dueno/servicio';
import * as repo from './repositorio';

async function principal(deps: Deps) {
  const c = await repo.canchaPrincipal(deps.db);
  if (!c) throw new Error('La cancha no está configurada.');
  return c;
}

export const obtenerCancha = principal;

/** RF-26..RF-28. D26: no afecta reservas existentes, que guardan sus reglas congeladas. */
export async function guardarConfiguracion(
  deps: Deps,
  datos: { nombre: string; telefonoDueno: string; config: Configuracion },
  descripcion: string,
): Promise<void> {
  if (datos.nombre.trim().length < 2) throw new ErrorRegla('datos_invalidos', 'Ingrese el nombre de la cancha.');
  validarConfiguracion(datos.config);
  const c = await principal(deps);
  await deps.db.transaction(async (tx) => {
    await repo.actualizarCancha(tx, c.id, { ...datos, nombre: datos.nombre.trim(), telefonoDueno: datos.telefonoDueno.replace(/\D/g, '') });
    await registrar(tx, deps.ahora(), descripcion);
  });
}

const CBU_VALIDO = /^\d{22}$/;

/** RF-29, D48: reautenticación, auditoría destacada y aviso visible en el panel. */
export async function guardarDatosBancarios(deps: Deps, duenoId: string, d: DatosBancarios, contrasena: string): Promise<void> {
  if (!(await verificarContrasenaDueno(deps, duenoId, contrasena)))
    throw new ErrorRegla('datos_invalidos', 'Contraseña incorrecta.');
  const datos = { alias: d.alias.trim(), cbu: d.cbu.replace(/\s/g, ''), banco: d.banco.trim(), titular: d.titular.trim() };
  if (!datos.alias || !datos.banco || !datos.titular) throw new ErrorRegla('datos_invalidos', 'Complete todos los datos bancarios.');
  if (!CBU_VALIDO.test(datos.cbu)) throw new ErrorRegla('datos_invalidos', 'El CBU o CVU debe tener 22 dígitos.');
  const c = await principal(deps);
  const ahora = deps.ahora();
  await deps.db.transaction(async (tx) => {
    await repo.guardarDatosBancarios(tx, c.id, datos, ahora);
    await registrar(tx, ahora, `Cambió los datos bancarios (alias ${datos.alias}, CBU terminado en ${datos.cbu.slice(-4)})`, true);
  });
}
