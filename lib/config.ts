import "server-only";
import { cache } from "react";
import { z } from "zod";
import { db } from "./db";
import { normalizarChave, type TipoPix } from "./pix";

const texto = z.string().catch("");
const valor = z.number().int().min(0).nullable().catch(null);

const esquema = z.object({
  nomeLoja: z.string().min(1).catch("Beads Coloridos"),
  whatsapp: texto, // só dígitos, com DDD
  instagram: texto, // sem @
  emailContato: texto,
  vendedorNome: texto,
  vendedorDocumento: texto,
  vendedorEndereco: texto,
  pixTipo: z.enum(["cpf", "cnpj", "email", "telefone", "aleatoria"]).nullable().catch(null),
  pixChave: texto,
  pixNome: texto,
  pixCidade: texto,
  retiradaAtiva: z.boolean().catch(false),
  retiradaTexto: texto,
  frete: z.object({ N: valor, NE: valor, CO: valor, SE: valor, S: valor }).catch({ N: null, NE: null, CO: null, SE: null, S: null }),
  freteGratisAcima: valor,
  avisarLoja: z.boolean().catch(true),
  avisarCliente: z.boolean().catch(true),
  avisosPara: texto, // número que recebe os avisos; vazio = o WhatsApp da loja
  whatsappConectado: z.boolean().catch(false),
  evolutionCriada: z.boolean().catch(false), // a instância foi criada por este painel
  evolutionUrl: texto,
  evolutionInstancia: texto,
  evolutionChave: texto, // segredo: nunca enviar ao navegador, use configSemSegredo()
  horasParaPagar: z.number().int().min(1).max(240).catch(48),
});
export type Config = z.infer<typeof esquema>;

export async function lerConfig(): Promise<Config> {
  const [l] = await db()`select dados from configuracoes where id = 1`;
  const c = esquema.parse(l?.dados ?? {});
  // Valores iniciais opcionais do servidor, até a loja salvar os seus no painel.
  c.whatsapp ||= process.env.WHATSAPP_LOJA ?? "";
  c.evolutionUrl ||= process.env.EVOLUTION_URL ?? "";
  c.evolutionInstancia ||= process.env.EVOLUTION_INSTANCE ?? "";
  c.evolutionChave ||= process.env.EVOLUTION_API_KEY ?? "";
  if (!c.pixChave && process.env.PIX_CHAVE) {
    c.pixChave = process.env.PIX_CHAVE;
    c.pixTipo = (process.env.PIX_TIPO as TipoPix) || null;
  }
  return c;
}
export const obterConfig = cache(lerConfig);

/** Grava só os campos recebidos, sem mexer nos demais. */
export async function salvarConfig(parcial: Partial<Config>): Promise<void> {
  const sql = db();
  await sql`update configuracoes set dados = dados || ${sql.json(parcial as never)}, atualizado_em = now() where id = 1`;
}

export function pixPronto(c: Config): boolean {
  return !!c.pixTipo && !!normalizarChave(c.pixTipo, c.pixChave) && !!c.pixNome.trim() && !!c.pixCidade.trim();
}
export function entregaPronta(c: Config): boolean {
  return c.retiradaAtiva || Object.values(c.frete).some((v) => v != null);
}
/** A loja só aceita pedidos quando consegue receber e entregar. */
export function lojaAberta(c: Config): boolean {
  return pixPronto(c) && entregaPronta(c);
}

export function whatsappPronto(c: Config): boolean {
  return !!c.evolutionUrl && !!c.evolutionInstancia && !!c.evolutionChave && c.whatsappConectado;
}
/** Versão segura para enviar a componentes do navegador (só no painel): sem a chave da Evolution API. */
export function configSemSegredo(c: Config) {
  const { evolutionChave, ...resto } = c;
  return { ...resto, temEvolutionChave: !!evolutionChave };
}
