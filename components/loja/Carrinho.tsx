"use client";
import Link from "next/link";
import { useState } from "react";
import { mudarQuantidade } from "@/lib/carrinho";
import { reais } from "@/lib/dinheiro";
import { Quantidade } from "./Quantidade";
import { useCotacao } from "./usarCotacao";

export function Falha({ recarregar }: { recarregar: () => void }) {
  return <div className="aviso mal linha entre" role="alert" style={{ marginTop: 24 }}><span>Não conseguimos carregar os preços. Confira sua internet.</span><button className="btn menor claro" onClick={recarregar}>Tentar de novo</button></div>;
}
export function CarrinhoVazio() {
  return <div className="vazio" style={{ marginTop: 26 }}><h2>Seu carrinho está vazio</h2><p>Que tal dar uma olhada nas peças da loja?</p><Link className="btn" href="/produtos">Ver produtos</Link></div>;
}

export function Carrinho() {
  const { carrinho, cotacao, linhas, falhou, recarregar, subtotal, temProblema } = useCotacao();
  const [aviso, setAviso] = useState("");
  if (carrinho?.length === 0) return <CarrinhoVazio />;
  if (falhou) return <Falha recarregar={recarregar} />;
  if (!carrinho || !cotacao) return <p role="status" className="suave" style={{ marginTop: 26 }}>Carregando seu carrinho…</p>;
  const falta = cotacao.regras.freteGratisAcima != null && cotacao.envio ? cotacao.regras.freteGratisAcima - subtotal : null;
  return (
    <div className="compra">
      <p role="status" className="so-leitor">{aviso}</p>
      <ul>
        {linhas.map((l) => (
          <li className="item" key={l.opcaoId + l.personalizacao}>
            <span className="foto">{l.c?.imagemId && <img src={`/img/${l.c.imagemId}/p`} alt="" width="88" height="88" />}</span>
            <div>
              <h2>{l.c ? <Link href={`/produtos/${l.c.slug}`}>{l.c.nome}</Link> : "Peça indisponível"}</h2>
              {l.c?.opcaoNome && <p className="suave">{l.c.opcaoNome}</p>}
              {l.personalizacao && <p className="pequeno">Personalização: {l.personalizacao}</p>}
              {l.problema && <p className="erro">{l.problema}</p>}
            </div>
            <span className="preco">{l.c && reais(l.c.preco * l.quantidade)}</span>
            <div className="acoes">
              {l.c?.disponivel && <Quantidade valor={l.quantidade} max={Math.min(50, l.c.estoque ?? 50)} mudar={(n) => mudarQuantidade(l, n)} rotulo={`Quantidade de ${l.c.nome}`} />}
              <button className="link" onClick={() => { mudarQuantidade(l, 0); setAviso(`${l.c?.nome ?? "Peça"} removida do carrinho.`); document.getElementById("conteudo")?.focus(); }}>Remover<span className="so-leitor"> {l.c?.nome}</span></button>
            </div>
          </li>
        ))}
      </ul>
      <aside className="resumo" aria-label="Resumo">
        <dl className="valores"><div className="total" style={{ border: 0, padding: 0 }}><dt>Subtotal</dt><dd>{reais(subtotal)}</dd></div></dl>
        <p className="pequeno">{falta == null ? "O frete aparece na próxima etapa." : falta > 0 ? `Faltam ${reais(falta)} para ganhar frete grátis.` : "Seu pedido ganhou frete grátis."}</p>
        {!cotacao.aberta && <p className="aviso atencao">A loja ainda não está recebendo pedidos. Volte em breve.</p>}
        {temProblema || !cotacao.aberta ? <button className="btn largo" disabled>Finalizar pedido</button> : <Link className="btn largo" href="/finalizar">Finalizar pedido</Link>}
        <Link className="link" href="/produtos" style={{ textAlign: "center" }}>Continuar comprando</Link>
      </aside>
    </div>
  );
}
