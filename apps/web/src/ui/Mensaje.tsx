interface Props {
  resultado: { ok: true; mensaje?: string } | { ok: false; error: string } | null;
}

/** Muestra el resultado de una acción con un rol accesible para lectores de pantalla. */
export function Mensaje({ resultado }: Props) {
  if (!resultado) return null;
  if (!resultado.ok) return <div className="alerta error" role="alert">{resultado.error}</div>;
  if (resultado.mensaje) return <div className="alerta exito" role="status">{resultado.mensaje}</div>;
  return null;
}
