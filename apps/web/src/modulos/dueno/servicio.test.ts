import { ErrorRegla, instanteAR } from '@futbol5/dominio';
import { describe, expect, it } from 'vitest';
import { crearEntorno } from '@/pruebas/db-prueba';
import { cerrarSesion, establecerDueno, ingresar, validarSesion } from './servicio';

const AHORA = instanteAR('2026-11-11', 10 * 60);

describe('sesión del dueño', () => {
  it('ingresa, valida y cierra la sesión', async () => {
    const { deps } = await crearEntorno(AHORA);
    await establecerDueno(deps, 'Dueno', 'una-contrasena-larga');
    const s = await ingresar(deps, 'dueno', 'una-contrasena-larga', '1.1.1.1');
    expect(await validarSesion(deps, s.token)).toBeTruthy();
    await cerrarSesion(deps, s.token);
    expect(await validarSesion(deps, s.token)).toBeNull();
  });

  it('bloquea tras 5 intentos fallidos', async () => {
    const { deps } = await crearEntorno(AHORA);
    await establecerDueno(deps, 'dueno', 'una-contrasena-larga');
    for (let i = 0; i < 5; i++) await expect(ingresar(deps, 'dueno', 'mal', '1.1.1.1')).rejects.toThrow(ErrorRegla);
    await expect(ingresar(deps, 'dueno', 'una-contrasena-larga', '1.1.1.1')).rejects.toThrow(/Demasiados intentos/);
  });

  it('cambiar la contraseña cierra las sesiones abiertas y no crea un segundo dueño', async () => {
    const { deps, pg } = await crearEntorno(AHORA);
    await establecerDueno(deps, 'dueno', 'una-contrasena-larga');
    const s = await ingresar(deps, 'dueno', 'una-contrasena-larga', '1.1.1.1');
    await establecerDueno(deps, 'dueno', 'otra-contrasena-larga');
    expect(await validarSesion(deps, s.token)).toBeNull();
    expect((await pg.query('SELECT count(*)::int AS n FROM duenos')).rows).toEqual([{ n: 1 }]);
  });
});
