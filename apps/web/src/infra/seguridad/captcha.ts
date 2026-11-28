import 'server-only';
import { ErrorRegla } from '@futbol5/dominio';

const URL_VERIFICACION = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
export const CAMPO_CAPTCHA = 'cf-turnstile-response';

export interface OpcionesCaptcha {
  secreto: string | undefined;
  fetch?: typeof fetch;
}

/**
 * D23, RF-04: verificación anti-bot con Cloudflare Turnstile (gratuito).
 * Si no hay clave configurada, el control queda desactivado y rige solo el límite de
 * solicitudes pendientes por dispositivo, que se aplica siempre.
 * Ante una falla de red se rechaza la solicitud (falla cerrada) con un mensaje para reintentar.
 */
export async function verificarCaptcha(token: string, ip: string, op: OpcionesCaptcha): Promise<void> {
  if (!op.secreto) return;
  if (!token) throw new ErrorRegla('datos_invalidos', 'Complete la verificación de seguridad antes de enviar.');
  const cuerpo = new URLSearchParams({ secret: op.secreto, response: token });
  if (ip && ip !== 'desconocida') cuerpo.set('remoteip', ip);
  let ok = false;
  try {
    const r = await (op.fetch ?? fetch)(URL_VERIFICACION, { method: 'POST', body: cuerpo, signal: AbortSignal.timeout(5000) });
    ok = r.ok && ((await r.json()) as { success?: boolean }).success === true;
  } catch {
    throw new ErrorRegla('datos_invalidos', 'No pudimos completar la verificación de seguridad. Intente nuevamente.');
  }
  if (!ok) throw new ErrorRegla('datos_invalidos', 'La verificación de seguridad falló o venció. Vuelva a intentarlo.');
}

/** Verificación con la configuración del entorno. */
export const verificarCaptchaDelEntorno = (token: string, ip: string) =>
  verificarCaptcha(token, ip, { secreto: process.env.TURNSTILE_SECRET_KEY });
