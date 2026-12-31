import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Comprar } from "@/components/loja/Comprar";
import { Grade } from "@/components/loja/Card";
import { Compartilhar } from "@/components/loja/Compartilhar";
import { Dados } from "@/components/loja/Dados";
import { Galeria } from "@/components/loja/Galeria";
import { listarVitrine, produtoPorSlug, urlImagem } from "@/lib/catalogo";
import { comMaterial, dadosProduto, descricaoProduto, previa, trilha } from "@/lib/seo";
import { urlSite } from "@/lib/site";

const obter = cache(produtoPorSlug);
type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = await obter((await params).slug);
  if (!p) return { title: "Produto não encontrado" };
  const title = comMaterial(p.nome), description = descricaoProduto(p), url = `/produtos/${p.slug}`, capa = p.imagens[0];
  return { title, description, alternates: { canonical: url }, openGraph: previa({ title, description, url, imagem: capa && urlImagem(capa.id, "c") }) };
}

export default async function PaginaProduto({ params }: P) {
  const p = await obter((await params).slug);
  if (!p) notFound();
  const outras = p.categoria_slug ? (await listarVitrine({ categoria: p.categoria_slug, limite: 5 })).filter((o) => o.id !== p.id).slice(0, 4) : [];
  const caminho: [string, string][] = [["Início", "/"], ["Produtos", "/produtos"]];
  if (p.categoria_slug) caminho.push([p.categoria_nome!, `/categorias/${p.categoria_slug}`]);
  caminho.push([p.nome, `/produtos/${p.slug}`]);
  return (
    <div className="caixa secao">
      <Dados json={dadosProduto(p, urlSite())} />
      <Dados json={trilha(urlSite(), caminho)} />
      <nav aria-label="Você está em" className="pequeno" style={{ marginBottom: 18 }}>
        <Link className="link" href="/produtos">Produtos</Link>
        {p.categoria_slug && <> / <Link className="link" href={`/categorias/${p.categoria_slug}`}>{p.categoria_nome}</Link></>}
      </nav>
      <div className="produto">
        <Galeria nome={p.nome} imagens={p.imagens} />
        <div className="pilha" style={{ gap: 20 }}>
          <h1>{p.nome}</h1>
          <Comprar opcoes={p.opcoes} personalizavel={p.personalizavel} />
          {p.descricao && <p className="descricao">{p.descricao}</p>}
          <dl className="ficha">
            {p.medidas && <><dt>Medidas</dt><dd>{p.medidas}</dd></>}
            <dt>Preparo</dt><dd>{p.prazo_dias === 0 ? "Pronta para envio depois do pagamento" : `Até ${p.prazo_dias} ${p.prazo_dias === 1 ? "dia útil" : "dias úteis"} depois do pagamento`}</dd>
            <dt>Pagamento</dt><dd>Pix</dd>
          </dl>
          <p className="pequeno suave">Contém peças pequenas. Não recomendado para menores de 3 anos.</p>
          <Compartilhar key={p.slug} titulo={comMaterial(p.nome)} url={`${urlSite()}/produtos/${p.slug}`} foto={p.imagens[0] && urlImagem(p.imagens[0].id, "c")} arquivo={`${p.slug}.jpg`} />
        </div>
      </div>
      {outras.length > 0 && (
        <section className="pilha" style={{ gap: 26, marginTop: 64 }} aria-labelledby="t-outras">
          <div className="linha entre"><h2 id="t-outras">Mais em {p.categoria_nome}</h2><Link className="link" href={`/categorias/${p.categoria_slug}`}>Ver todos</Link></div>
          <Grade produtos={outras} cedo={false} />
        </section>
      )}
    </div>
  );
}
