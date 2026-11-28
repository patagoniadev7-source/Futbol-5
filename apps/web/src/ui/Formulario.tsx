'use client';
import { createContext, useContext, useTransition } from 'react';

const Enviando = createContext(false);

interface Props {
  accion: (datos: FormData) => void;
  className?: string;
  children: React.ReactNode;
}

/**
 * Formulario que invoca una acción del servidor sin vaciar los campos al terminar.
 * Con `<form action>` React reinicia el formulario tras cada envío, y si hubo un error
 * la persona tendría que volver a escribir todo.
 */
export function Formulario({ accion, className, children }: Props) {
  const [enviando, iniciar] = useTransition();
  return (
    <Enviando.Provider value={enviando}>
      <form
        className={className}
        onSubmit={(e) => {
          e.preventDefault();
          const submitter = (e.nativeEvent as SubmitEvent).submitter;
          const datos = new FormData(e.currentTarget, submitter);
          iniciar(() => accion(datos));
        }}
      >
        {children}
      </form>
    </Enviando.Provider>
  );
}

export const useEnviando = (): boolean => useContext(Enviando);
