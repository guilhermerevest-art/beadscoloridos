"use server";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { entregaPronta, lerConfig, lojaAberta } from "@/lib/config";
import { processarAvisos } from "@/lib/avisos";
import { dentroDoLimite, ipDoVisitante } from "@/lib/limite";
import { cotar, criarPedido, esquemaPedido, informarPagamento, localizarPedido, type Cotado, type ResultadoPedido } from "@/lib/pedidos";
import type { RegrasFrete } from "@/lib/frete";

export type Cotacao = { itens: Cotado[]; regras: RegrasFrete; retirada: { ativa: boolean; texto: string }; aberta: boolean; envio: boolean };

export async function cotarCarrinho(ids: string[]): Promise<Cotacao> {
  const ok = z.array(z.uuid()).max(40).safeParse([...new Set(ids)].slice(0, 40));
  const [c, itens] = await Promise.all([lerConfig(), cotar(ok.success ? ok.data : [])]);
  return {
    itens: [...itens.values()],
    regras: { frete: c.frete, freteGratisAcima: c.freteGratisAcima },
    retirada: { ativa: c.retiradaAtiva, texto: c.retiradaTexto },
    aberta: lojaAberta(c),
    envio: entregaPronta(c) && Object.values(c.frete).some((v) => v != null),
  };
}

export async function fecharPedido(dados: unknown): Promise<ResultadoPedido> {
  // Erro de digitação não gasta tentativa; o limite é folgado porque celulares dividem o mesmo IP.
  if (!esquemaPedido.safeParse(dados).success) return criarPedido(dados);
  if (!(await dentroDoLimite(`pedido:${await ipDoVisitante()}`, 40, 60)))
    return { ok: false, erro: "Muitas tentativas seguidas. Espere um pouco e tente de novo." };
  const r = await criarPedido(dados);
  if (r.ok) after(processarAvisos);
  return r;
}

export async function jaPaguei(token: string): Promise<string | null> {
  if (typeof token !== "string") return "Pedido inválido.";
  const erro = await informarPagamento(token);
  if (!erro) after(processarAvisos);
  return erro;
}

export async function procurarPedido(_: { erro: string; numero: string; email: string } | null, f: FormData) {
  const numero = String(f.get("numero") ?? "").replace(/\D/g, "").slice(0, 12);
  const email = String(f.get("email") ?? "").slice(0, 160);
  if (!(await dentroDoLimite(`busca:${await ipDoVisitante()}`, 10, 15))) return { erro: "Muitas tentativas. Espere 15 minutos e tente de novo.", numero, email };
  const token = await localizarPedido(numero, email);
  if (!token) return { erro: "Não achamos um pedido com esse número e e-mail. Confira os dois e tente de novo.", numero, email };
  redirect(`/pedido/${token}`);
}
