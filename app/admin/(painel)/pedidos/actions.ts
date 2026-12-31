"use server";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { exigirAdmin } from "@/lib/auth";
import { processarAvisos } from "@/lib/avisos";
import { db } from "@/lib/db";
import { mudarStatus } from "@/lib/pedidos";
import { STATUS } from "@/lib/status";
import { errosDe, type Estado } from "../../_lib/form";

const esquemaMudar = z.object({
  id: z.uuid(), de: z.enum(STATUS), para: z.enum(STATUS),
  rastreio: z.string().trim().max(60, "Use no máximo 60 letras e números.").optional(),
  mensagem: z.string().trim().max(500, "Use no máximo 500 letras.").optional(),
});
export async function acaoMudarStatus(_: Estado, f: FormData): Promise<Estado> {
  await exigirAdmin();
  const d = esquemaMudar.safeParse(Object.fromEntries(f));
  if (!d.success) return errosDe(d.error);
  const { id, de, para, rastreio, mensagem } = d.data;
  const erro = await mudarStatus(id, de, para, { rastreio, mensagem });
  if (erro) return { erro };
  revalidatePath("/", "layout"); // cancelar ou reativar mexe no estoque da loja
  after(() => processarAvisos());
  return { ok: "Pedido atualizado." };
}

const esquemaNota = z.object({ id: z.uuid(), nota: z.string().trim().max(2000, "Use no máximo 2000 letras.") });
export async function acaoNota(_: Estado, f: FormData): Promise<Estado> {
  await exigirAdmin();
  const d = esquemaNota.safeParse(Object.fromEntries(f));
  if (!d.success) return errosDe(d.error);
  const r = await db()`update pedidos set nota_interna = ${d.data.nota} where id = ${d.data.id}`;
  if (!r.count) return { erro: "Pedido não encontrado." };
  revalidatePath(`/admin/pedidos/${d.data.id}`);
  return { ok: "Anotação salva." };
}

const esquemaRastreio = z.object({ id: z.uuid(), rastreio: z.string().trim().max(60, "Use no máximo 60 letras e números.") });
export async function acaoRastreio(_: Estado, f: FormData): Promise<Estado> {
  await exigirAdmin();
  const d = esquemaRastreio.safeParse(Object.fromEntries(f));
  if (!d.success) return errosDe(d.error);
  const r = await db()`update pedidos set rastreio = ${d.data.rastreio}, atualizado_em = now()
    where id = ${d.data.id} and entrega = 'envio' and status in ('enviado', 'entregue')`;
  if (!r.count) return { erro: "Só dá para mudar o rastreio depois de marcar o pedido como enviado." };
  revalidatePath("/", "layout");
  return { ok: "Rastreio salvo." };
}
