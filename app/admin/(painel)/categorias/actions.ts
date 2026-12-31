"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigirAdmin } from "@/lib/auth";
import { db, type Tx } from "@/lib/db";
import { paraSlug } from "@/lib/texto";
import { errosDe, type Estado } from "../../_lib/form";

const nome = z.string().trim().min(2, "Digite o nome da categoria.").max(60, "Use no máximo 60 letras.");
const PERDIDA: Estado = { erro: "Não encontramos essa categoria. Atualize a página." };

/** Nome repetido ou endereço novo, tudo sob a mesma trava. */
async function preparar(tx: Tx, n: string, id: string | null): Promise<string | null> {
  await tx`select pg_advisory_xact_lock(hashtextextended('categorias', 0))`;
  const outras = await tx`select nome, slug from categorias where id is distinct from ${id}::uuid`;
  if (outras.some((o) => o.nome.toLowerCase() === n.toLowerCase())) return null;
  const base = paraSlug(n), usados = new Set(outras.map((o) => o.slug as string));
  let slug = base;
  for (let i = 2; usados.has(slug); i++) slug = `${base}-${i}`;
  return slug;
}
const REPETIDA: Estado = { erro: "Confira o nome.", campos: { nome: "Já existe uma categoria com esse nome." } };

export async function acaoCriarCategoria(_: Estado, f: FormData): Promise<Estado> {
  await exigirAdmin();
  const d = z.object({ nome }).safeParse(Object.fromEntries(f));
  if (!d.success) return errosDe(d.error, "Confira o nome.");
  const ok = await db().begin(async (tx) => {
    const slug = await preparar(tx, d.data.nome, null);
    if (!slug) return false;
    await tx`insert into categorias (nome, slug, posicao) values (${d.data.nome}, ${slug}, (select coalesce(max(posicao), -1) + 1 from categorias))`;
    return true;
  });
  if (!ok) return REPETIDA;
  revalidatePath("/", "layout");
  return { ok: `Categoria "${d.data.nome}" criada.` };
}

export async function acaoRenomearCategoria(_: Estado, f: FormData): Promise<Estado> {
  await exigirAdmin();
  const d = z.object({ id: z.uuid(), nome }).safeParse(Object.fromEntries(f));
  if (!d.success) return errosDe(d.error, "Confira o nome.");
  const r = await db().begin(async (tx): Promise<Estado> => {
    const slug = await preparar(tx, d.data.nome, d.data.id);
    if (!slug) return REPETIDA;
    const u = await tx`update categorias set nome = ${d.data.nome}, slug = ${slug} where id = ${d.data.id}`;
    return u.count ? { ok: "Nome salvo." } : PERDIDA;
  });
  if (r.ok) revalidatePath("/", "layout");
  return r;
}

export async function acaoMoverCategoria(_: Estado, f: FormData): Promise<Estado> {
  await exigirAdmin();
  const d = z.object({ id: z.uuid(), passo: z.enum(["-1", "1"]).transform(Number) }).safeParse(Object.fromEntries(f));
  if (!d.success) return PERDIDA;
  const ok = await db().begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(hashtextextended('categorias', 0))`;
    const ids = (await tx`select id from categorias order by posicao, nome`).map((l) => l.id as string);
    const i = ids.indexOf(d.data.id), j = i + d.data.passo;
    if (i < 0) return false;
    if (j >= 0 && j < ids.length) [ids[i], ids[j]] = [ids[j]!, ids[i]!];
    for (const [posicao, id] of ids.entries()) await tx`update categorias set posicao = ${posicao} where id = ${id}`;
    return true;
  });
  if (!ok) return PERDIDA;
  revalidatePath("/", "layout");
  return { ok: "Ordem atualizada." };
}

export async function acaoExcluirCategoria(_: Estado, f: FormData): Promise<Estado> {
  await exigirAdmin();
  const d = z.object({ id: z.uuid() }).safeParse(Object.fromEntries(f));
  if (!d.success) return PERDIDA;
  await db()`delete from categorias where id = ${d.data.id}`;
  revalidatePath("/", "layout");
  return { ok: "Categoria excluída." };
}
