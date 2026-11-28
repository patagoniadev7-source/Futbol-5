import { redirect } from 'next/navigation';
import { deps } from '@/infra/contexto';
import { tokenSesion } from '@/infra/web/cookies';
import { FormIngreso } from '@/modulos/dueno/componentes/FormIngreso';
import { validarSesion } from '@/modulos/dueno/servicio';

export const metadata = { title: 'Ingreso del dueño', robots: { index: false } };

export default async function Ingresar() {
  if (await validarSesion(deps, await tokenSesion())) redirect('/admin');
  return (
    <main className="contenedor" style={{ maxWidth: 420, paddingTop: 48 }}>
      <div className="tarjeta">
        <h1>Panel de la cancha</h1>
        <FormIngreso />
      </div>
    </main>
  );
}
