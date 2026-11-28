# Futbol-5

Sistema de reservas para una cancha de fútbol: los clientes consultan la disponibilidad y piden turnos
desde el celular, sin cuenta; el dueño confirma, gestiona la agenda y configura horarios, precios y plazos.
Requisitos: `requisitos-cancha-futbol.md` (carpeta del proyecto).

## Arquitectura

```
packages/dominio   Reglas de negocio puras (TypeScript, sin dependencias). Ver su README.
apps/preview       Prototipo navegable de validación (datos en el navegador). Solo referencia.
apps/web           Aplicación Next.js (App Router): páginas, acciones del servidor y acceso a datos.
  src/modulos/     Un módulo por área: reservas, hora-fija, canchas, dueno, clientes, auditoria, whatsapp.
                   Cada uno con repositorio (datos), servicio (casos de uso), acciones (web) y componentes.
  src/infra/       Base de datos, seguridad, cookies y utilidades web compartidas.
  src/app/         Rutas: (publico) para clientes, admin para el dueño.
```

Las dependencias van en un solo sentido: `app → modulos → dominio`. El dominio no conoce la base de datos
ni el framework; los servicios reciben sus dependencias (`db`, reloj, azar) para poder probarse.

Garantías clave:

- **Sin doble reserva (RNF-01):** restricción de exclusión en PostgreSQL sobre cancha + intervalo, más un
  bloqueo por cancha dentro de cada transacción.
- **Plazos confiables (RNF-10):** la disponibilidad se calcula con el estado efectivo (hora límite guardada),
  y los plazos se consolidan antes de cada escritura y en una tarea programada idempotente.
- **Reglas congeladas (D26):** cada reserva guarda precio, seña y ventana de cancelación vigentes al crearse.
- **Seguridad del dueño:** contraseña con bcrypt, límite de intentos, sesiones en base con token cifrado,
  cookies `httpOnly`/`SameSite=Strict`, reautenticación y auditoría al cambiar datos bancarios (D48).

## Desarrollo local

Requiere Node 22 y PostgreSQL 14+ (con la extensión `btree_gist`, incluida en Neon y Supabase).

```bash
npm install
cp apps/web/.env.example apps/web/.env.local   # complete DATABASE_URL
cd apps/web
npm run db:migrar
npm run db:dueno -- dueno     # crea la cancha y el usuario del dueño (pide la contraseña)
npm run dev                   # http://localhost:3000  ·  panel en /admin
```

`npm run db:dueno` también sirve para recuperar la cuenta (cambia la contraseña y cierra las sesiones).

## Pruebas

```bash
npm test          # dominio + servicios contra PostgreSQL en memoria (PGlite)
npm run typecheck
```

## Despliegue (Vercel + PostgreSQL administrado)

1. Crear la base (Neon o Supabase) y ejecutar `npm run db:migrar` y `npm run db:dueno` contra ella.
2. Importar el repositorio en Vercel con raíz `apps/web` y definir `DATABASE_URL` y `CRON_SECRET`.
   Para el CAPTCHA, crear un widget gratuito de Cloudflare Turnstile y definir `TURNSTILE_SITE_KEY`
   y `TURNSTILE_SECRET_KEY` (sin ellas rige solo el límite de pendientes por dispositivo).
3. `vercel.json` programa la consolidación de plazos. No es crítica para la disponibilidad (ver arriba).
