import Link from "next/link";
import { esgotado, urlImagem, type Produto } from "@/lib/catalogo";
import { reais } from "@/lib/dinheiro";

type Nivel = "h2" | "h3";
export function Card({ p, cedo, nivel: Nome }: { p: Produto; cedo?: boolean; nivel: Nivel }) {
  const precos = p.opcoes.map((o) => o.preco);
  const min = Math.min(...precos);
  const img = p.imagens[0];
  return (
    <li className="card">
      <Link href={`/produtos/${p.slug}`}>
        <span className="foto">
          {img ? <img src={urlImagem(img.id)} alt="" width="560" height="560" loading={cedo ? "eager" : "lazy"} decoding="async" /> : <span className="sem-foto">Foto em breve</span>}
          {esgotado(p) && <span className="etiqueta selo">Esgotado</span>}
        </span>
        <Nome>{p.nome}</Nome>
        <span className="preco">{Math.max(...precos) > min && <small>a partir de </small>}{reais(min)}</span>
        {p.opcoes.every((o) => o.estoque == null) && <span className="pequeno suave">Sob encomenda</span>}
        {p.prazo_dias === 0 && p.opcoes.some((o) => (o.estoque ?? 0) > 0) && <span className="pequeno suave">Pronta entrega</span>}
      </Link>
    </li>
  );
}
export function Grade({ produtos, nivel = "h3", cedo = true }: { produtos: Produto[]; cedo?: boolean; nivel?: Nivel }) {
  return <ul className="grade">{produtos.map((p, i) => <Card key={p.id} p={p} cedo={cedo && i < 4} nivel={nivel} />)}</ul>;
}
