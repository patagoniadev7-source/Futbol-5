import { FormMiHoraFija } from '@/modulos/hora-fija/componentes/FormMiHoraFija';

export const metadata = { title: 'Mi hora fija' };

export default function MiHoraFija() {
  return (
    <div className="tarjeta">
      <h1>Mi hora fija</h1>
      <p className="suave">Consulte las fechas, cancele una puntual o pida la renovación.</p>
      <FormMiHoraFija />
    </div>
  );
}
