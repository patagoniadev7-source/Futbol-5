'use client';
import Script from 'next/script';
import { useEffect, useRef, useState } from 'react';

interface Turnstile {
  render(el: HTMLElement, op: { sitekey: string; language?: string; theme?: string; size?: string }): string;
  remove(id: string): void;
}

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

/**
 * Widget de Cloudflare Turnstile (D23). Agrega al formulario el campo `cf-turnstile-response`.
 * El token sirve una sola vez: cuando cambia `reinicio` (p. ej. tras un error) se genera uno nuevo.
 */
export function Captcha({ sitekey, reinicio }: { sitekey: string; reinicio?: unknown }) {
  const ref = useRef<HTMLDivElement>(null);
  const [listo, setListo] = useState(false);

  useEffect(() => {
    const t = window.turnstile;
    const el = ref.current;
    if (!listo || !t || !el) return;
    const id = t.render(el, { sitekey, language: 'es', theme: 'auto', size: 'flexible' });
    return () => {
      t.remove(id);
      el.replaceChildren(); // que no quede un token ya usado dentro del formulario
    };
  }, [listo, sitekey, reinicio]);

  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" onReady={() => setListo(true)} />
      <div ref={ref} style={{ minHeight: 65 }} />
    </>
  );
}
