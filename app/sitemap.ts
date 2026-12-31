import type { MetadataRoute } from "next";
import { categoriasVitrine, listarVitrine, urlImagem } from "@/lib/catalogo";
import { urlSite } from "@/lib/site";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const u = urlSite();
  const [cats, produtos] = await Promise.all([categoriasVitrine(), listarVitrine({ limite: 5000 })]);
  const recente = (ps: typeof produtos) => (ps.length ? new Date(Math.max(...ps.map((p) => +new Date(p.atualizado_em)))) : undefined);
  return [
    { url: `${u}/`, lastModified: recente(produtos) },
    { url: `${u}/produtos`, lastModified: recente(produtos) },
    ...cats.map((c) => ({ url: `${u}/categorias/${c.slug}`, lastModified: recente(produtos.filter((p) => p.categoria_slug === c.slug)) })),
    ...produtos.map((p) => ({ url: `${u}/produtos/${p.slug}`, lastModified: p.atualizado_em, images: p.imagens.map((i) => u + urlImagem(i.id, "g")) })),
    { url: `${u}/o-que-sao-hama-beads` }, { url: `${u}/trocas` }, { url: `${u}/privacidade` },
  ];
}
