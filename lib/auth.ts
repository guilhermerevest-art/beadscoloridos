import "server-only";
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "./db";
import { conferirSenha, criarHash, iguais, sha256 } from "./senha";
import { dentroDoLimite, ipDoVisitante } from "./limite";

const COOKIE = "loja_sessao";
const DIAS = 14;
export type Admin = { id: string; email: string };

export const adminAtual = cache(async (): Promise<Admin | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [a] = await db()<Admin[]>`
    select a.id, a.email from sessoes s join administradores a on a.id = s.admin_id
    where s.token_hash = ${sha256(token)} and s.expira_em > now()`;
  return a ?? null;
});

/** Chame no início de TODA página e TODA server action do painel. */
export async function exigirAdmin(): Promise<Admin> {
  const a = await adminAtual();
  if (!a) redirect("/admin/entrar");
  return a;
}

async function abrirSessao(adminId: string) {
  const token = randomBytes(32).toString("base64url");
  const sql = db();
  await sql`delete from sessoes where expira_em < now()`;
  await sql`insert into sessoes (token_hash, admin_id, expira_em) values (${sha256(token)}, ${adminId}, now() + ${DIAS} * interval '1 day')`;
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && !process.env.PERMITIR_HTTP, path: "/", maxAge: DIAS * 86400,
  });
}

/** Devolve a mensagem de erro, ou nulo se entrou. */
export async function entrar(email: string, senha: string): Promise<string | null> {
  const ip = await ipDoVisitante();
  const e = email.trim().toLowerCase();
  if (!(await dentroDoLimite(`login:${ip}`, 10, 15)) || !(await dentroDoLimite(`login:${e}`, 200, 15)))
    return "Muitas tentativas. Espere 15 minutos e tente de novo.";
  const [a] = await db()`select id, senha_hash from administradores where email = ${e}`;
  // Mesmo tempo de resposta quando o e-mail não existe.
  const ok = await conferirSenha(senha, a?.senha_hash ?? `${"00".repeat(16)}:${"00".repeat(32)}`);
  if (!a || !ok) return "E-mail ou senha incorretos.";
  await abrirSessao(a.id);
  return null;
}

export async function sair() {
  const c = await cookies();
  const token = c.get(COOKIE)?.value;
  if (token) await db()`delete from sessoes where token_hash = ${sha256(token)}`;
  c.delete(COOKIE);
}

export async function existeAdmin(): Promise<boolean> {
  const [l] = await db()`select exists(select 1 from administradores) as sim`;
  return l!.sim;
}

/** Só funciona enquanto não houver nenhum administrador e com o código do servidor. */
export async function criarPrimeiroAdmin(codigo: string, email: string, senha: string): Promise<string | null> {
  if (!(await dentroDoLimite(`setup:${await ipDoVisitante()}`, 10, 15))) return "Muitas tentativas. Espere 15 minutos.";
  const esperado = process.env.SETUP_TOKEN;
  if (!esperado || esperado.length < 16 || !iguais(codigo.trim(), esperado)) return "Código de ativação incorreto.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return "Digite um e-mail válido.";
  if (senha.length < 10) return "Use uma senha com pelo menos 10 caracteres.";
  const hash = await criarHash(senha);
  const id = await db().begin(async (tx) => {
    await tx`lock table administradores in exclusive mode`;
    const [n] = await tx`select count(*)::int as n from administradores`;
    if (n!.n > 0) return null;
    const [a] = await tx`insert into administradores (email, senha_hash) values (${email.trim().toLowerCase()}, ${hash}) returning id`;
    return a!.id as string;
  });
  if (!id) return "O acesso já foi criado. Entre com seu e-mail e senha.";
  await abrirSessao(id);
  return null;
}

export async function trocarSenha(adminId: string, atual: string, nova: string): Promise<string | null> {
  if (nova.length < 10) return "Use uma senha com pelo menos 10 caracteres.";
  if (!(await dentroDoLimite(`senha:${adminId}`, 10, 15))) return "Muitas tentativas. Espere 15 minutos.";
  const [a] = await db()`select senha_hash from administradores where id = ${adminId}`;
  if (!a || !(await conferirSenha(atual, a.senha_hash))) return "A senha atual está incorreta.";
  await db()`update administradores set senha_hash = ${await criarHash(nova)} where id = ${adminId}`;
  await db()`delete from sessoes where admin_id = ${adminId}`;
  await abrirSessao(adminId);
  return null;
}
