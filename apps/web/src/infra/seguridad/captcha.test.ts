import { describe, expect, it, vi } from 'vitest';
import { verificarCaptcha } from './captcha';

const respuesta = (cuerpo: unknown, ok = true) => vi.fn(async () => ({ ok, json: async () => cuerpo }) as Response);

describe('captcha', () => {
  it('sin clave configurada no verifica', async () => {
    const f = respuesta({ success: false });
    await expect(verificarCaptcha('', '1.1.1.1', { secreto: undefined, fetch: f })).resolves.toBeUndefined();
    expect(f).not.toHaveBeenCalled();
  });
  it('exige el token cuando está activo', async () => {
    await expect(verificarCaptcha('', '1.1.1.1', { secreto: 's', fetch: respuesta({ success: true }) })).rejects.toThrow(/Complete/);
  });
  it('acepta un token válido y envía secreto, token e IP', async () => {
    const f = respuesta({ success: true });
    await verificarCaptcha('tok', '1.1.1.1', { secreto: 's', fetch: f });
    const cuerpo = (f.mock.calls[0] as unknown as [string, { body: URLSearchParams }])[1].body;
    expect(Object.fromEntries(cuerpo)).toEqual({ secret: 's', response: 'tok', remoteip: '1.1.1.1' });
  });
  it('rechaza un token inválido y falla cerrada ante error de red', async () => {
    await expect(verificarCaptcha('tok', '', { secreto: 's', fetch: respuesta({ success: false }) })).rejects.toThrow(/falló/);
    const caida = vi.fn(async () => {
      throw new Error('red');
    });
    await expect(verificarCaptcha('tok', '', { secreto: 's', fetch: caida as never })).rejects.toThrow(/No pudimos/);
  });
});
