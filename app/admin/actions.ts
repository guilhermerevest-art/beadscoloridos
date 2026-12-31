"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { criarPrimeiroAdmin, entrar, exigirAdmin, sair } from "@/lib/auth";
import { errosDe, type Estado } from "./_lib/form";

// As duas primeiras ações são as únicas públicas do painel: elas criam a sessão.
const esquemaEntrar = z.object({
  email: z.string().trim().min(1, "Digite seu e-mail.").max(160),
  senha: z.string().min(1, "Digite sua senha.").max(200),
});
export async function acaoEntrar(_: Estado, f: FormData): Promise<Estado> {
  const d = esquemaEntrar.safeParse(Object.fromEntries(f));
  if (!d.success) return errosDe(d.error);
  const erro = await entrar(d.data.email, d.data.senha);
  if (erro) return { erro };
  redirect("/admin");
}

const esquemaPrimeiro = z.object({
  codigo: z.string().trim().min(1, "Digite o código de ativação.").max(300),
  email: z.string().trim().pipe(z.email("Digite um e-mail válido.").max(160)),
  senha: z.string().min(10, "Use uma senha com pelo menos 10 caracteres.").max(200),
  repetir: z.string(),
}).refine((d) => d.senha === d.repetir, { path: ["repetir"], message: "As senhas não são iguais." });
export async function acaoPrimeiroAcesso(_: Estado, f: FormData): Promise<Estado> {
  const d = esquemaPrimeiro.safeParse(Object.fromEntries(f));
  if (!d.success) return errosDe(d.error);
  const erro = await criarPrimeiroAdmin(d.data.codigo, d.data.email, d.data.senha);
  if (erro) return { erro };
  redirect("/admin");
}

export async function acaoSair(): Promise<void> {
  await exigirAdmin();
  await sair();
  redirect("/admin/entrar");
}
