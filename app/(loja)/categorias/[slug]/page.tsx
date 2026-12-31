import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Dados } from "@/components/loja/Dados";
import { Vitrine } from "@/components/loja/Vitrine";
import { categoriasVitrine, listarVitrine, urlImagem } from "@/lib/catalogo";
import { comMaterial, previa, resumir, textoCategoria, trilha } from "@/lib/seo";
import { urlSite } from "@/lib/site";

const obter = cache(async (slug: string) => {
  const cats = await categoriasVitrine();
  const atual = cats.find((c) => c.slug === slug);
  return atual ? { cats, atual, produtos: await listarVitrine({ categoria: slug }) } : null;
});
type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const d = await obter((await params).slug);
  if (!d) return { title: "Categoria não encontrada" };
  const title = comMaterial(d.atual.nome), description = resumir(textoCategoria(d.atual), 158), url = `/categorias/${d.atual.slug}`;
  const capa = d.produtos.find((p) => p.imagens[0])?.imagens[0];
  return { title, description, alternates: { canonical: url }, openGraph: previa({ title, description, url, imagem: capa && urlImagem(capa.id, "c") }) };
}

export default async function PaginaCategoria({ params }: P) {
  const d = await obter((await params).slug);
  if (!d) notFound();
  const { cats, atual, produtos } = d;
  return (
    <div className="caixa secao">
      <Dados json={trilha(urlSite(), [["Início", "/"], ["Produtos", "/produtos"], [atual.nome, `/categorias/${atual.slug}`]])} />
      <Vitrine titulo={comMaterial(atual.nome)} texto={textoCategoria(atual)} cats={cats} produtos={produtos} categoria={atual.slug} />
    </div>
  );
}
