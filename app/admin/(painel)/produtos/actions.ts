"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigirAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { lerReais } from "@/lib/dinheiro";
import { guardarFoto } from "@/lib/fotos";
import { paraSlug } from "@/lib/texto";
import { errosDe, type Estado } from "../../_lib/form";

const esquemaOpcao = z.object({
  id: z.uuid().nullable(),
  nome: z.string().trim().max(80, "Use no máximo 80 letras."),
  preco: z.string().max(20).transform((t, c) => {
    const v = lerReais(t);
    if (v == null) c.addIssue({ code: "custom", message: "Digite o preço, por exemplo 19,90." });
    else if (v <= 0) c.addIssue({ code: "custom", message: "O preço precisa ser maior que zero." });
    else if (v > 100_000_00) c.addIssue({ code: "custom", message: "O preço máximo é R$ 100.000,00." });
    return v ?? 0;
  }),
  /** Nulo = sob encomenda. */
  estoque: z.string().trim().nullable().transform((t, c) => {
    if (t === null) return null;
    if (!/^\d{1,6}$/.test(t)) { c.addIssue({ code: "custom", message: "Digite quantas peças você tem. Use 0 se acabou." }); return 0; }
    return Number(t);
  }),
  estoqueOriginal: z.number().int().nullable(),
});
const esquemaProduto = z.object({
  id: z.uuid().nullable(),
  nome: z.string().trim().min(2, "Digite o nome do produto.").max(120, "Use no máximo 120 letras."),
  descricao: z.string().trim().max(4000, "Use no máximo 4000 letras."),
  medidas: z.string().trim().max(200, "Use no máximo 200 letras."),
  categoriaId: z.uuid().nullable(),
  prazoDias: z.string().trim().regex(/^\d{1,3}$/, "Digite o número de dias, de 0 a 365.").transform(Number).pipe(z.number().max(365, "Digite o número de dias, de 0 a 365.")),
  personalizavel: z.boolean(), destaque: z.boolean(), ativo: z.boolean(),
  originais: z.array(z.uuid()).max(100),
  opcoes: z.array(esquemaOpcao).max(40, "Use no máximo 40 opções."),
}).superRefine((d, c) => {
  if (d.ativo && !d.opcoes.length) c.addIssue({ code: "custom", path: ["opcoes"], message: "Para aparecer na loja, o produto precisa de pelo menos uma opção com preço." });
  const vistos = new Set<string>();
  d.opcoes.forEach((o, i) => {
    const n = o.nome.toLowerCase();
    if (!n && d.opcoes.length > 1) c.addIssue({ code: "custom", path: ["opcoes", i, "nome"], message: "Com mais de uma opção, cada uma precisa de um nome." });
    else if (n && vistos.has(n)) c.addIssue({ code: "custom", path: ["opcoes", i, "nome"], message: "Já existe uma opção com esse nome." });
    vistos.add(n);
  });
});
export type EntradaProduto = z.input<typeof esquemaProduto>;
/** conflitos: estoque atual das opções que mudaram enquanto o formulário estava aberto. */
export type EstadoProduto = Estado & { conflitos?: Record<string, number | null> };

const DESATUALIZADO = "As opções deste produto mudaram em outra tela. Copie o que digitou, atualize a página e tente de novo.";

export async function acaoSalvarProduto(_: EstadoProduto, entrada: EntradaProduto): Promise<EstadoProduto> {
  await exigirAdmin();
  const lido = esquemaProduto.safeParse(entrada);
  if (!lido.success) return errosDe(lido.error);
  const d = lido.data;

  const r = await db().begin(async (tx): Promise<EstadoProduto | { id: string }> => {
    // Mesma ordem de travas da compra (opções, depois produto), para nunca travarem uma à outra.
    const atuais = d.id ? await tx<{ id: string; estoque: number | null }[]>`select id, estoque from opcoes where produto_id = ${d.id} order by id for update` : [];
    let ativoAntes = false, slug = "";
    if (d.id) {
      const [p] = await tx`select ativo, slug from produtos where id = ${d.id} for no key update`;
      if (!p) return { erro: "Este produto foi excluído." };
      ativoAntes = p.ativo; slug = p.slug;
    }
    const porId = new Map(atuais.map((o) => [o.id, o.estoque]));
    // Só mexe nas opções que o formulário conhecia, e que são mesmo deste produto.
    if (porId.size !== new Set(d.originais).size || d.originais.some((o) => !porId.has(o))) return { erro: DESATUALIZADO };
    const enviados = d.opcoes.flatMap((o) => o.id ?? []);
    if (new Set(enviados).size !== enviados.length || enviados.some((o) => !porId.has(o))) return { erro: DESATUALIZADO };

    const conflitos: Record<string, number | null> = {};
    const campos: Record<string, string> = {};
    d.opcoes.forEach((o, i) => {
      if (!o.id) return;
      const agora = porId.get(o.id)!;
      if (agora === o.estoqueOriginal) return;
      conflitos[o.id] = agora;
      campos[`opcoes.${i}.estoque`] = `O estoque mudou de ${o.estoqueOriginal ?? "sob encomenda"} para ${agora ?? "sob encomenda"} enquanto você editava. Já colocamos o número atual aqui.`;
    });
    if (Object.keys(conflitos).length) return { erro: "Nada foi salvo: o estoque mudou enquanto você editava, provavelmente por uma venda. Confira o número e salve de novo.", campos, conflitos };

    if (d.categoriaId) {
      const [c] = await tx`select id from categorias where id = ${d.categoriaId} for key share`;
      if (!c) return { erro: "Confira os campos destacados.", campos: { categoriaId: "Essa categoria foi excluída. Escolha outra." } };
    }
    // Produto publicado mantém o endereço, para links já compartilhados continuarem funcionando.
    if (!ativoAntes) {
      const base = paraSlug(d.nome);
      await tx`select pg_advisory_xact_lock(hashtextextended('slug-produto', 0))`;
      const usados = new Set((await tx`select slug from produtos where (slug = ${base} or slug like ${`${base}-%`}) and id is distinct from ${d.id}::uuid`).map((l) => l.slug as string));
      slug = base;
      for (let n = 2; usados.has(slug); n++) slug = `${base}-${n}`;
    }
    const dados = { nome: d.nome, slug, descricao: d.descricao, medidas: d.medidas, categoria_id: d.categoriaId, prazo_dias: d.prazoDias, personalizavel: d.personalizavel, destaque: d.destaque, ativo: d.ativo };
    let id = d.id;
    if (id) await tx`update produtos set ${tx(dados)}, atualizado_em = now() where id = ${id}`;
    else id = (await tx`insert into produtos ${tx(dados)} returning id`)[0]!.id as string;

    const removidas = [...porId.keys()].filter((o) => !enviados.includes(o));
    if (removidas.length) await tx`delete from opcoes where produto_id = ${id} and id in ${tx(removidas)}`;
    for (const [posicao, o] of d.opcoes.entries()) {
      if (o.id) await tx`update opcoes set nome = ${o.nome}, preco = ${o.preco}, estoque = ${o.estoque}, posicao = ${posicao} where id = ${o.id} and produto_id = ${id}`;
      else await tx`insert into opcoes (produto_id, nome, preco, estoque, posicao) values (${id}, ${o.nome}, ${o.preco}, ${o.estoque}, ${posicao})`;
    }
    return { id };
  });
  if (!("id" in r)) return r;
  revalidatePath("/", "layout");
  redirect(`/admin/produtos/${r.id}?salvo=${Date.now()}${d.id ? "" : "&novo=1"}`);
}

const esquemaId = z.uuid();
const PERDIDO: Estado = { erro: "Não encontramos este item. Atualize a página." };

export async function acaoAtivar(_: Estado, f: FormData): Promise<Estado> {
  await exigirAdmin();
  const d = z.object({ id: z.uuid(), ativo: z.enum(["sim", "nao"]) }).safeParse(Object.fromEntries(f));
  if (!d.success) return PERDIDO;
  const { id, ativo } = d.data;
  const r = await db().begin(async (tx) => {
    const opcoes = await tx`select id from opcoes where produto_id = ${id} order by id for update`;
    if (ativo === "sim" && !opcoes.length) return "Coloque pelo menos uma opção com preço antes de publicar.";
    const u = await tx`update produtos set ativo = ${ativo === "sim"}, atualizado_em = now() where id = ${id}`;
    return u.count ? null : PERDIDO.erro!;
  });
  if (r) return { erro: r };
  revalidatePath("/", "layout");
  return { ok: ativo === "sim" ? "Publicado na loja." : "Tirado da loja." };
}

export async function acaoExcluirProduto(_: Estado, f: FormData): Promise<Estado> {
  await exigirAdmin();
  const id = esquemaId.safeParse(f.get("id"));
  if (!id.success) return PERDIDO;
  await db().begin(async (tx) => {
    await tx`select id from opcoes where produto_id = ${id.data} order by id for update`;
    await tx`delete from produtos where id = ${id.data}`;
  });
  revalidatePath("/", "layout");
  redirect("/admin/produtos?excluido=1");
}

export async function acaoExemplos(_: Estado): Promise<Estado> {
  await exigirAdmin();
  const { criarExemplos } = await import("@/lib/exemplos");
  await criarExemplos();
  revalidatePath("/", "layout");
  return { ok: "Produtos de exemplo criados como rascunho." };
}

// ---- Fotos ----
export async function acaoEnviarFoto(produtoId: string, f: FormData): Promise<Estado> {
  await exigirAdmin();
  const id = esquemaId.safeParse(produtoId);
  const foto = f.get("foto");
  if (!id.success || !(foto instanceof File) || !foto.size) return { erro: "Não recebemos a foto. Tente de novo." };
  if (foto.size > 4_000_000) return { erro: "Essa foto é grande demais." };
  const erro = await guardarFoto(id.data, Buffer.from(await foto.arrayBuffer()));
  if (erro) return { erro };
  revalidatePath("/", "layout");
  return { ok: "Foto enviada." };
}

export async function acaoMoverFoto(imagemId: string, passo: number): Promise<Estado> {
  await exigirAdmin();
  const d = z.object({ id: z.uuid(), passo: z.union([z.literal(-1), z.literal(1)]) }).safeParse({ id: imagemId, passo });
  if (!d.success) return PERDIDO;
  const ok = await db().begin(async (tx) => {
    const [p] = await tx`select id from produtos where id = (select produto_id from imagens where id = ${d.data.id}) for no key update`;
    if (!p) return false;
    const ids = (await tx`select id from imagens where produto_id = ${p.id} order by posicao, criado_em`).map((l) => l.id as string);
    const i = ids.indexOf(d.data.id), j = i + d.data.passo;
    if (i < 0) return false;
    if (j >= 0 && j < ids.length) [ids[i], ids[j]] = [ids[j]!, ids[i]!];
    for (const [posicao, id] of ids.entries()) await tx`update imagens set posicao = ${posicao} where id = ${id}`;
    return true;
  });
  if (!ok) return PERDIDO;
  revalidatePath("/", "layout");
  return { ok: "Ordem atualizada." };
}

export async function acaoAltFoto(_: Estado, f: FormData): Promise<Estado> {
  await exigirAdmin();
  const d = z.object({ id: z.uuid(), alt: z.string().trim().max(160, "Use no máximo 160 letras.") }).safeParse(Object.fromEntries(f));
  if (!d.success) return errosDe(d.error);
  const r = await db()`update imagens set alt = ${d.data.alt} where id = ${d.data.id}`;
  if (!r.count) return PERDIDO;
  revalidatePath("/", "layout");
  return { ok: "Descrição salva." };
}

export async function acaoExcluirFoto(imagemId: string): Promise<Estado> {
  await exigirAdmin();
  const id = esquemaId.safeParse(imagemId);
  if (!id.success) return PERDIDO;
  await db()`delete from imagens where id = ${id.data}`;
  revalidatePath("/", "layout");
  return { ok: "Foto excluída." };
}
