import Link from "next/link";
import { Contas } from "@/components/loja/Contas";
import { Grade } from "@/components/loja/Card";
import type { Categoria, Produto } from "@/lib/catalogo";

type Props = { titulo: string; texto?: string; cats: Categoria[]; produtos: Produto[]; categoria?: string; busca?: string; ordem?: string };

export function Vitrine({ titulo, texto, cats, produtos, categoria = "", busca = "", ordem = "" }: Props) {
  const link = (slug: string) => {
    // Sem busca nem ordem, cada categoria tem endereço próprio, que é o que aparece no Google.
    if (!busca && !ordem) return slug ? `/categorias/${slug}` : "/produtos";
    const q = new URLSearchParams();
    if (slug) q.set("categoria", slug);
    if (busca) q.set("busca", busca);
    if (ordem) q.set("ordem", ordem);
    return `/produtos?${q}`;
  };
  return (
    <>
      <h1>{titulo}</h1>
      {texto && <p style={{ marginTop: 14, maxWidth: "68ch" }}>{texto}</p>}
      <div className="filtros">
        {cats.length > 0 && (
          <nav className="cats" aria-label="Categorias">
            <Link href={link("")} aria-current={!categoria ? "page" : undefined}>Tudo</Link>
            {cats.map((c) => <Link key={c.id} href={link(c.slug)} aria-current={c.slug === categoria ? "page" : undefined}>{c.nome}</Link>)}
          </nav>
        )}
        <form action="/produtos" role="search" key={`${categoria}|${busca}|${ordem}`}>
          {categoria && <input type="hidden" name="categoria" value={categoria} />}
          <input type="search" name="busca" id="busca" defaultValue={busca} placeholder="Buscar peça" aria-label="Buscar peça" maxLength={80} />
          <select name="ordem" id="ordem" defaultValue={ordem} aria-label="Ordenar por">
            <option value="">Mais novos</option><option value="menor-preco">Menor preço</option><option value="maior-preco">Maior preço</option>
          </select>
          <button className="btn">Buscar</button>
        </form>
      </div>
      {busca && produtos.length > 0 && <p className="suave" style={{ marginBottom: 18 }}>{produtos.length === 1 ? "1 peça encontrada" : `${produtos.length} peças encontradas`} para “{busca}”.</p>}
      {produtos.length ? <Grade produtos={produtos} nivel="h2" /> : (
        <div className="vazio">
          <Contas className="arte" nome="cacto" alt="" />
          <h2>{busca || categoria ? "Nenhuma peça por aqui" : "As primeiras peças estão a caminho"}</h2>
          {busca || categoria ? <><p>Tente outra palavra ou veja a loja toda.</p><Link className="btn" href="/produtos">Ver todos os produtos</Link></> : <p>Volte em breve para ver as novidades.</p>}
        </div>
      )}
    </>
  );
}
