import type { Metadata } from "next";
import Link from "next/link";
import { Contas } from "@/components/loja/Contas";
import { Grade } from "@/components/loja/Card";
import { categoriasVitrine, listarVitrine, type Ordem } from "@/lib/catalogo";

type Busca = Promise<Record<string, string | string[] | undefined>>;
const um = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export async function generateMetadata({ searchParams }: { searchParams: Busca }): Promise<Metadata> {
  const cat = um((await searchParams).categoria);
  const nome = cat && (await categoriasVitrine()).find((c) => c.slug === cat)?.nome;
  return { title: nome || "Produtos", alternates: { canonical: nome ? `/produtos?categoria=${cat}` : "/produtos" } };
}

export default async function Produtos({ searchParams }: { searchParams: Busca }) {
  const s = await searchParams;
  const categoria = um(s.categoria), busca = um(s.busca), ordem = um(s.ordem) as Ordem;
  const [cats, produtos] = await Promise.all([categoriasVitrine(), listarVitrine({ categoria, busca, ordem })]);
  const atual = cats.find((c) => c.slug === categoria);
  const link = (slug: string) => {
    const q = new URLSearchParams();
    if (slug) q.set("categoria", slug);
    if (busca) q.set("busca", busca);
    if (ordem) q.set("ordem", ordem);
    return `/produtos${q.size ? `?${q}` : ""}`;
  };
  return (
    <div className="caixa secao">
      <h1>{atual?.nome ?? "Produtos"}</h1>
      <div className="filtros">
        {cats.length > 0 && (
          <nav className="cats" aria-label="Categorias">
            <Link href={link("")} aria-current={!categoria ? "page" : undefined}>Tudo</Link>
            {cats.map((c) => <Link key={c.id} href={link(c.slug)} aria-current={c.slug === categoria ? "page" : undefined}>{c.nome}</Link>)}
          </nav>
        )}
        <form action="/produtos" role="search" key={`${busca}|${ordem}`}>
          {categoria && <input type="hidden" name="categoria" value={categoria} />}
          <input type="search" name="busca" id="busca" defaultValue={busca} placeholder="Buscar peça" aria-label="Buscar peça" maxLength={80} />
          <select name="ordem" id="ordem" defaultValue={ordem} aria-label="Ordenar por">
            <option value="">Mais novos</option><option value="menor-preco">Menor preço</option><option value="maior-preco">Maior preço</option>
          </select>
          <button className="btn">Buscar</button>
        </form>
      </div>
      {busca && produtos.length > 0 && <p className="suave" style={{ marginBottom: 18 }}>{produtos.length === 1 ? "1 peça encontrada" : `${produtos.length} peças encontradas`} para “{busca}”.</p>}
      {produtos.length ? <Grade produtos={produtos} /> : (
        <div className="vazio">
          <Contas className="arte" nome="cacto" alt="" pino="#f3c9dc" />
          <h2>{busca || categoria ? "Nenhuma peça por aqui" : "As primeiras peças estão a caminho"}</h2>
          {busca || categoria ? <><p>Tente outra palavra ou veja a loja toda.</p><Link className="btn" href="/produtos">Ver todos os produtos</Link></> : <p>Volte em breve para ver as novidades.</p>}
        </div>
      )}
    </div>
  );
}
