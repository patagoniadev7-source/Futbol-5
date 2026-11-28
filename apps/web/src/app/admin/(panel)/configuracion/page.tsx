import { deps } from '@/infra/contexto';
import { FormBanco } from '@/modulos/canchas/componentes/FormBanco';
import { FormConfiguracion } from '@/modulos/canchas/componentes/FormConfiguracion';
import { obtenerDatosBancarios } from '@/modulos/canchas/repositorio';
import { obtenerCancha } from '@/modulos/canchas/servicio';

export const metadata = { title: 'Configuración' };

export default async function Configuracion() {
  const cancha = await obtenerCancha(deps);
  const banco = await obtenerDatosBancarios(deps.db, cancha.id);
  return (
    <div className="pila">
      <h1>Configuración</h1>
      <FormConfiguracion nombre={cancha.nombre} telefonoDueno={cancha.telefonoDueno} config={cancha.config} />
      <FormBanco actuales={banco && { alias: banco.alias, cbu: banco.cbu, banco: banco.banco, titular: banco.titular }} />
    </div>
  );
}
