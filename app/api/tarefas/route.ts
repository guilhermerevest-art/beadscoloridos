import { expirarVencidos } from "@/lib/pedidos";
import { processarAvisos } from "@/lib/avisos";
import { iguais } from "@/lib/senha";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Chamado pelo agendador da Vercel: cancela pedidos vencidos e reenvia avisos pendentes. */
export async function GET(req: Request) {
  const segredo = process.env.CRON_SECRET;
  if (!segredo || !iguais(req.headers.get("authorization") ?? "", `Bearer ${segredo}`)) return new Response("Não autorizado", { status: 401 });
  await expirarVencidos();
  await processarAvisos();
  return Response.json({ ok: true });
}
