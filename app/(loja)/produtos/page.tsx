import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { Vitrine } from "@/components/loja/Vitrine";
import { categoriasVitrine, listarVitrine, type Ordem } from "@/lib/catalogo";
import { comMaterial, previa } from "@/lib/seo";

type Busca = Promise<Record<string, string | string[] | undefined>>;
const um = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const ler = async (b: Busca) => { const s = await b; return { categoria: um(s.categoria), busca: um(s.busca).trim(), ordem: um(s.ordem) as Ordem }; };

export async function generateMetadata({ searchParams }: { searchParams: Busca }): Promise<Metadata> {
  const { busca, ordem } = await ler(searchParams);
  const base = {
    title: "Peças prontas em hama beads",
    description: "Veja todas as peças em hama beads da loja: personagens, animais, escudos de times, letras, chaveiros e ímãs feitos à mão. Pague com Pix.",
  };
  // Buscas e listas reordenadas repetem as mesmas peças, então ficam fora do Google.
  return busca || ordem ? { ...base, robots: { index: false, follow: true } } : { ...base, alternates: { canonical: "/produtos" }, openGraph: previa({ ...base, url: "/produtos" }) };
}

export default async function Produtos({ searchParams }: { searchParams: Busca }) {
  const { categoria, busca, ordem } = await ler(searchParams);
  // Endereço antigo das categorias.
  if (categoria && !busca && !ordem) permanentRedirect(`/categorias/${encodeURIComponent(categoria)}`);
  const [cats, produtos] = await Promise.all([categoriasVitrine(), listarVitrine({ categoria, busca, ordem })]);
  const atual = cats.find((c) => c.slug === categoria);
  return <div className="caixa secao"><Vitrine titulo={atual ? comMaterial(atual.nome) : "Peças em hama beads"} {...{ cats, produtos, categoria, busca, ordem }} /></div>;
}
