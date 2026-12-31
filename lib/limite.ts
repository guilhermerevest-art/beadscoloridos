import "server-only";
import { headers } from "next/headers";
import { db } from "./db";

/** Conta uma tentativa e diz se ainda está dentro do limite. */
export async function dentroDoLimite(chave: string, maximo: number, minutos: number): Promise<boolean> {
  const [l] = await db()`
    insert into limites (chave, contagem, reinicia_em) values (${chave}, 1, now() + ${minutos} * interval '1 minute')
    on conflict (chave) do update set
      contagem = case when limites.reinicia_em < now() then 1 else limites.contagem + 1 end,
      reinicia_em = case when limites.reinicia_em < now() then excluded.reinicia_em else limites.reinicia_em end
    returning contagem`;
  if (Math.random() < 0.02) await db()`delete from limites where reinicia_em < now() - interval '1 day'`;
  return l!.contagem <= maximo;
}

/** Na Vercel, x-real-ip é definido pela plataforma e não pode ser forjado pelo visitante. */
export async function ipDoVisitante(): Promise<string> {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
}
