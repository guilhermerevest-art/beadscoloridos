import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Comprar } from "@/components/loja/Comprar";
import { Galeria } from "@/components/loja/Galeria";
import { esgotado, produtoPorSlug, urlImagem } from "@/lib/catalogo";
import { urlSite } from "@/lib/site";

const obter = cache(produtoPorSlug);
type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = await obter((await params).slug);
  if (!p) return { title: "Produto não encontrado" };
  const description = p.descricao.slice(0, 155) || `${p.nome}, peça artesanal em hama beads.`;
  return { title: p.nome, description, alternates: { canonical: `/produtos/${p.slug}` }, openGraph: { title: p.nome, description, images: p.imagens[0] ? [urlImagem(p.imagens[0].id, "g")] : [] } };
}

export default async function PaginaProduto({ params }: P) {
  const p = await obter((await params).slug);
  if (!p) notFound();
  const precos = p.opcoes.map((o) => o.preco / 100);
  const dados = {
    "@context": "https://schema.org", "@type": "Product", name: p.nome, description: p.descricao, image: p.imagens.map((i) => urlSite() + urlImagem(i.id, "g")),
    offers: { "@type": "AggregateOffer", priceCurrency: "BRL", lowPrice: Math.min(...precos), highPrice: Math.max(...precos), offerCount: precos.length, availability: `https://schema.org/${esgotado(p) ? "OutOfStock" : "InStock"}` },
  };
  return (
    <div className="caixa secao">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(dados).replace(/</g, "\\u003c") }} />
      <nav aria-label="Você está em" className="pequeno" style={{ marginBottom: 18 }}>
        <Link className="link" href="/produtos">Produtos</Link>
        {p.categoria_slug && <> / <Link className="link" href={`/produtos?categoria=${p.categoria_slug}`}>{p.categoria_nome}</Link></>}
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
        </div>
      </div>
    </div>
  );
}
