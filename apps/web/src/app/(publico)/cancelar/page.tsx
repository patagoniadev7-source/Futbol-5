import Link from 'next/link';
import { FormCancelar } from '@/modulos/reservas/componentes/FormCancelar';

export const metadata = { title: 'Cancelar reserva' };

export default function Cancelar() {
  return (
    <div className="tarjeta">
      <h1>Cancelar una reserva</h1>
      <p className="suave">Ingrese el teléfono con el que reservó y el código que recibió al hacer la solicitud.</p>
      <FormCancelar />
      <p className="suave" style={{ marginTop: 16 }}>
        ¿Es una hora fija? <Link href="/hora-fija/mi-hora-fija">Cancele una fecha desde Mi hora fija</Link>.
      </p>
    </div>
  );
}
