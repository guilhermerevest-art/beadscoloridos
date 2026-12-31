import "server-only";
import { db } from "./db";

export type Categoria = { id: string; nome: string; slug: string; posicao: number };
export type Opcao = { id: string; nome: string; preco: number; estoque: number | null };
export type Imagem = { id: string; alt: string };
export type Produto = {
  id: string; nome: string; slug: string; descricao: string; medidas: string;
  categoria_id: string | null; categoria_nome: string | null; categoria_slug: string | null;
  ativo: boolean; destaque: boolean; personalizavel: boolean; prazo_dias: number;
  opcoes: Opcao[]; imagens: Imagem[]; atualizado_em: Date;
};

/** Endereço da foto: p (lista), g (página da peça) ou c (JPEG para a prévia de links). As fotos nunca mudam depois de enviadas, então ficam em cache para sempre. */
export const urlImagem = (id: string, tamanho: "p" | "g" | "c" = "p") => `/img/${id}/${tamanho}`;

function consulta(filtro: ReturnType<ReturnType<typeof db>>, ordem: ReturnType<ReturnType<typeof db>>) {
  return db()<Produto[]>`
    select p.id, p.nome, p.slug, p.descricao, p.medidas, p.categoria_id, c.nome as categoria_nome, c.slug as categoria_slug,
      p.ativo, p.destaque, p.personalizavel, p.prazo_dias, p.atualizado_em,
      coalesce((select json_agg(json_build_object('id', o.id, 'nome', o.nome, 'preco', o.preco, 'estoque', o.estoque) order by o.posicao, o.id)
        from opcoes o where o.produto_id = p.id), '[]') as opcoes,
      coalesce((select json_agg(json_build_object('id', i.id, 'alt', i.alt) order by i.posicao, i.criado_em)
        from imagens i where i.produto_id = p.id), '[]') as imagens
    from produtos p left join categorias c on c.id = p.categoria_id
    ${filtro} ${ordem}`;
}

export type Ordem = "novidades" | "menor-preco" | "maior-preco";

export async function listarVitrine(f: { categoria?: string; busca?: string; ordem?: Ordem; destaque?: boolean; limite?: number } = {}): Promise<Produto[]> {
  const sql = db();
  const busca = f.busca?.trim().slice(0, 80).replace(/[\\%_]/g, "\\$&");
  const semAcento = (x: ReturnType<typeof sql>) => sql`translate(lower(${x}), 'áàâãéêíóôõúüç', 'aaaaeeiooouuc')`;
  const menorPreco = sql`(select min(o.preco) from opcoes o where o.produto_id = p.id)`;
  return consulta(
    sql`where p.ativo and exists (select 1 from opcoes o where o.produto_id = p.id)
      ${f.categoria ? sql`and c.slug = ${f.categoria}` : sql``}
      ${f.destaque ? sql`and p.destaque` : sql``}
      ${busca ? sql`and ${semAcento(sql`p.nome || ' ' || p.descricao || ' ' || coalesce(c.nome, '')`)} like '%' || ${semAcento(sql`${busca}::text`)} || '%'` : sql``}`,
    sql`order by ${f.ordem === "menor-preco" ? sql`${menorPreco},` : f.ordem === "maior-preco" ? sql`${menorPreco} desc,` : sql``} p.criado_em desc, p.id limit ${f.limite ?? 200}`,
  );
}

export async function produtoPorSlug(slug: string): Promise<Produto | null> {
  const sql = db();
  const [p] = await consulta(sql`where p.slug = ${slug} and p.ativo`, sql``);
  return p && p.opcoes.length ? p : null;
}

/** Categorias com ao menos um produto à venda. */
export async function categoriasVitrine(): Promise<Categoria[]> {
  return db()<Categoria[]>`select id, nome, slug, posicao from categorias c
    where exists (select 1 from produtos p where p.categoria_id = c.id and p.ativo) order by posicao, nome`;
}

export const esgotado = (p: Pick<Produto, "opcoes">) => p.opcoes.every((o) => o.estoque === 0);

// ---- Painel ----
export async function listarTodos(): Promise<Produto[]> {
  const sql = db();
  return consulta(sql``, sql`order by p.criado_em desc, p.id`);
}
export async function produtoPorId(id: string): Promise<Produto | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const sql = db();
  const [p] = await consulta(sql`where p.id = ${id}`, sql``);
  return p ?? null;
}
export async function todasCategorias(): Promise<(Categoria & { produtos: number })[]> {
  return db()<(Categoria & { produtos: number })[]>`select id, nome, slug, posicao,
    (select count(*)::int from produtos p where p.categoria_id = c.id) as produtos from categorias c order by posicao, nome`;
}
