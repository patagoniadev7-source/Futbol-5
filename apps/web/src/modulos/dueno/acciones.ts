'use server';
import { redirect } from 'next/navigation';
import { deps } from '@/infra/contexto';
import { borrarSesion, guardarSesion, ipCliente, tokenSesion } from '@/infra/web/cookies';
import { ejecutar, texto, type ResultadoAccion } from '@/infra/web/acciones';
import { cerrarSesion, ingresar } from './servicio';

export async function ingresarAccion(_previo: unknown, f: FormData): Promise<ResultadoAccion> {
  const resultado = await ejecutar(async () => {
    const sesion = await ingresar(deps, texto(f, 'usuario'), texto(f, 'contrasena'), await ipCliente());
    await guardarSesion(sesion.token, sesion.expiraEn);
  });
  if (resultado.ok) redirect('/admin');
  return resultado;
}

export async function salirAccion(): Promise<void> {
  const token = await tokenSesion();
  if (token) await cerrarSesion(deps, token);
  await borrarSesion();
  redirect('/admin/ingresar');
}
