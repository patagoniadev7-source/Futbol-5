import { timingSafeEqual } from 'node:crypto';
import { deps } from '@/infra/contexto';
import { consolidarPlazos } from '@/modulos/reservas/servicio';

/**
 * Consolida los plazos vencidos (RF-40..RF-42). La disponibilidad ya se calcula con el estado
 * efectivo, así que esta tarea solo deja la base al día; si se atrasa, no hay reservas mal mostradas.
 * Vercel Cron la invoca con "Authorization: Bearer $CRON_SECRET".
 */
export async function GET(req: Request): Promise<Response> {
  const secreto = process.env.CRON_SECRET;
  const recibido = req.headers.get('authorization') ?? '';
  const esperado = `Bearer ${secreto}`;
  if (!secreto || recibido.length !== esperado.length || !timingSafeEqual(Buffer.from(recibido), Buffer.from(esperado)))
    return new Response('No autorizado', { status: 401 });
  const aplicados = await consolidarPlazos(deps.db, deps.ahora());
  return Response.json({ aplicados });
}
