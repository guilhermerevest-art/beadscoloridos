"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigirAdmin, trocarSenha } from "@/lib/auth";
import { salvarConfig, type Config } from "@/lib/config";
import { lerReais } from "@/lib/dinheiro";
import { REGIOES, type Regiao } from "@/lib/frete";
import { limparTexto, normalizarChave } from "@/lib/pix";
import { errosDe, type Estado } from "../../_lib/form";

const curto = (max: number) => z.string().trim().max(max, `Use no máximo ${max} letras.`);
const marcado = z.literal("on").optional().transform(Boolean);

async function guardar(parcial: Partial<Config>, ok: string): Promise<Estado> {
  await salvarConfig(parcial);
  revalidatePath("/", "layout");
  return { ok };
}

const esquemaLoja = z.object({
  nomeLoja: curto(60).min(2, "Digite o nome da loja."),
  whatsapp: z.string().max(30).transform((t) => t.replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "")).pipe(z.string().regex(/^(\d{10,11})?$/, "Digite o número com DDD, por exemplo (34) 99999-9999.")),
  instagram: z.string().trim().max(200).transform((t) => t.replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/[/?].*$/, "")).pipe(z.string().regex(/^[A-Za-z0-9._]{0,30}$/, "Digite só o nome do perfil, por exemplo beadscoloridos.")),
  emailContato: z.string().trim().toLowerCase().pipe(z.union([z.literal(""), z.email().max(160)], "Digite um e-mail válido.")),
});
export async function acaoLoja(_: Estado, f: FormData): Promise<Estado> {
  await exigirAdmin();
  const d = esquemaLoja.safeParse(Object.fromEntries(f));
  return d.success ? guardar(d.data, "Dados da loja salvos.") : errosDe(d.error);
}

const esquemaVendedor = z.object({
  vendedorNome: curto(120),
  vendedorDocumento: curto(30).transform((t, c) => {
    if (!t) return "";
    const cpf = normalizarChave("cpf", t);
    if (cpf) return cpf.replace(/(...)(...)(...)(..)/, "$1.$2.$3-$4");
    const cnpj = normalizarChave("cnpj", t);
    if (cnpj) return cnpj.replace(/(..)(...)(...)(....)(..)/, "$1.$2.$3/$4-$5");
    c.addIssue({ code: "custom", message: "Esse CPF ou CNPJ não é válido. Confira os números." });
    return "";
  }),
  vendedorEndereco: curto(300),
});
export async function acaoVendedor(_: Estado, f: FormData): Promise<Estado> {
  await exigirAdmin();
  const d = esquemaVendedor.safeParse(Object.fromEntries(f));
  return d.success ? guardar(d.data, "Dados do vendedor salvos.") : errosDe(d.error);
}

const esquemaPix = z.object({
  pixTipo: z.enum(["cpf", "cnpj", "email", "telefone", "aleatoria"], "Escolha o tipo da chave."),
  pixChave: z.string().trim().min(1, "Digite a chave Pix.").max(100),
  pixNome: curto(60).refine((t) => limparTexto(t, 25), "Digite o nome de quem recebe."),
  pixCidade: curto(60).refine((t) => limparTexto(t, 15), "Digite a cidade."),
});
export async function acaoPix(_: Estado, f: FormData): Promise<Estado> {
  await exigirAdmin();
  const d = esquemaPix.safeParse(Object.fromEntries(f));
  if (!d.success) return errosDe(d.error);
  const pixChave = normalizarChave(d.data.pixTipo, d.data.pixChave);
  if (!pixChave) return { erro: "Confira os campos destacados.", campos: { pixChave: "Essa chave não combina com o tipo escolhido. Confira se digitou tudo certo." } };
  return guardar({ ...d.data, pixChave }, "Pix salvo. Confira o QR Code abaixo com o aplicativo do seu banco.");
}

const dinheiro = z.string().trim().max(20).transform((t, c) => {
  if (!t) return null;
  const v = lerReais(t);
  if (v == null || v > 100_000_00) { c.addIssue({ code: "custom", message: "Digite um valor, por exemplo 19,90." }); return null; }
  return v;
});
const esquemaEntrega = z.object({
  N: dinheiro, NE: dinheiro, CO: dinheiro, SE: dinheiro, S: dinheiro,
  freteGratisAcima: dinheiro,
  retiradaAtiva: marcado,
  retiradaTexto: curto(500),
  horasParaPagar: z.string().trim().regex(/^\d{1,3}$/, "Digite de 1 a 240 horas.").transform(Number).pipe(z.number().min(1, "Digite de 1 a 240 horas.").max(240, "Digite de 1 a 240 horas.")),
}).refine((d) => !d.retiradaAtiva || d.retiradaTexto, { path: ["retiradaTexto"], message: "Explique onde e quando o cliente pode retirar." });
export async function acaoEntrega(_: Estado, f: FormData): Promise<Estado> {
  await exigirAdmin();
  const d = esquemaEntrega.safeParse(Object.fromEntries(f));
  if (!d.success) return errosDe(d.error);
  const frete = Object.fromEntries((Object.keys(REGIOES) as Regiao[]).map((r) => [r, d.data[r]])) as Config["frete"];
  const { freteGratisAcima, retiradaAtiva, retiradaTexto, horasParaPagar } = d.data;
  return guardar({ frete, freteGratisAcima, retiradaAtiva, retiradaTexto, horasParaPagar }, "Entrega salva.");
}

const esquemaSenha = z.object({
  atual: z.string().min(1, "Digite a senha atual.").max(200),
  nova: z.string().min(10, "Use uma senha com pelo menos 10 caracteres.").max(200),
  repetir: z.string(),
}).refine((d) => d.nova === d.repetir, { path: ["repetir"], message: "As senhas não são iguais." });
export async function acaoSenha(_: Estado, f: FormData): Promise<Estado> {
  const admin = await exigirAdmin();
  const d = esquemaSenha.safeParse(Object.fromEntries(f));
  if (!d.success) return errosDe(d.error);
  const erro = await trocarSenha(admin.id, d.data.atual, d.data.nova);
  return erro ? { erro } : { ok: "Senha trocada. Os outros aparelhos precisam entrar de novo." };
}
