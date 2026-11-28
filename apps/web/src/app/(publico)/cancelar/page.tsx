import { FormCancelar } from '@/modulos/reservas/componentes/FormCancelar';

export const metadata = { title: 'Cancelar reserva' };

export default function Cancelar() {
  return (
    <div className="tarjeta">
      <h1>Cancelar una reserva</h1>
      <p className="suave">Ingrese el teléfono con el que reservó y el código que recibió al hacer la solicitud.</p>
      <FormCancelar />
    </div>
  );
}
