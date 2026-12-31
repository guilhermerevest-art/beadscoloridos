import type { Metadata } from "next";
import Link from "next/link";
import { exigirAdmin } from "@/lib/auth";
import { listarTodos, urlImagem, type Produto } from "@/lib/catalogo";
import { reais } from "@/lib/dinheiro";
import { BotaoAtivo, CriarExemplos } from "@/components/admin/ProdutoLista";

export const metadata: Metadata = { title: "Produtos" };

function preco(p: Produto) {
  if (!p.opcoes.length) return "Sem preço";
  const v = p.opcoes.map((o) => o.preco), min = Math.min(...v);
  return Math.max(...v) > min ? `A partir de ${reais(min)}` : reais(min);
}
function estoque(p: Produto) {
  if (!p.opcoes.length) return "Sem opções";
  const n = p.opcoes.reduce((s, o) => s + (o.estoque ?? 0), 0);
  if (p.opcoes.some((o) => o.estoque == null)) return n ? `${n} em estoque e sob encomenda` : "Sob encomenda";
  return n ? `${n} em estoque` : "Esgotado";
}

export default async function Produtos({ searchParams }: PageProps<"/admin/produtos">) {
  await exigirAdmin();
  const { excluido } = await searchParams;
  const produtos = await listarTodos();
  return (
    <div className="pilha">
      <div className="linha entre"><h1>Produtos</h1><Link href="/admin/produtos/novo" className="btn">Novo produto</Link></div>
      {excluido && <p className="aviso ok" role="status">Produto excluído.</p>}
      {produtos.length ? (
        <ul className="produtos">
          {produtos.map((p) => (
            <li key={p.id}>
              <Link href={`/admin/produtos/${p.id}`}>
                {p.imagens[0] ? <img src={urlImagem(p.imagens[0].id)} alt="" width={72} height={72} loading="lazy" /> : <span className="semfoto">Sem foto</span>}
                <span><b className="bloco">{p.nome}</b><span className="bloco">{preco(p)}</span><span className="suave pequeno bloco">{estoque(p)}</span></span>
              </Link>
              <BotaoAtivo id={p.id} ativo={p.ativo} nome={p.nome} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="vazio pilha">
          <h2>Nenhum produto ainda</h2>
          <p>Cadastre sua primeira peça, ou comece com alguns exemplos para ver como fica. Os exemplos ficam como rascunho e não aparecem na loja até você publicar.</p>
          <CriarExemplos />
        </div>
      )}
    </div>
  );
}
