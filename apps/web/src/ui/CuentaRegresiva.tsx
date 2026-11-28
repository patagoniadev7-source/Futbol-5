'use client';
import { duracionTexto } from '@futbol5/dominio';
import { useEffect, useState } from 'react';

/** Tiempo restante hasta `hasta` (epoch ms), actualizado cada 15 segundos. */
export function CuentaRegresiva({ hasta, vencido = 'Vencido' }: { hasta: number; vencido?: string }) {
  const [ahora, setAhora] = useState<number | null>(null);
  useEffect(() => {
    setAhora(Date.now());
    const t = setInterval(() => setAhora(Date.now()), 15_000);
    return () => clearInterval(t);
  }, []);
  if (ahora === null) return <span>…</span>;
  const resta = hasta - ahora;
  return <span className={resta < 15 * 60_000 ? 'urgente' : undefined}>{resta > 0 ? duracionTexto(resta) : vencido}</span>;
}
