'use client';
import { useEnviando } from './Formulario';

interface Props extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  pendiente?: string;
}

/** Botón de envío que se deshabilita mientras la acción del servidor está en curso. */
export function BotonEnviar({ children, pendiente = 'Enviando…', className = 'boton', ...resto }: Props) {
  const enviando = useEnviando();
  return (
    <button type="submit" className={className} disabled={enviando} aria-busy={enviando} {...resto}>
      {enviando ? pendiente : children}
    </button>
  );
}
