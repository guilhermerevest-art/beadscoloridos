"use client";
import Link from "next/link";
import { useState } from "react";
import { adicionar } from "@/lib/carrinho";
import { reais } from "@/lib/dinheiro";
import { Quantidade } from "./Quantidade";

type Opcao = { id: string; nome: string; preco: number; estoque: number | null };

export function Comprar({ opcoes, personalizavel }: { opcoes: Opcao[]; personalizavel: boolean }) {
  const [id, setId] = useState((opcoes.find((o) => o.estoque !== 0) ?? opcoes[0]!).id);
  const [qtd, setQtd] = useState(1);
  const [texto, setTexto] = useState("");
  const [posto, setPosto] = useState(false);
  const o = opcoes.find((x) => x.id === id) ?? opcoes[0]!;
  const max = Math.min(50, o.estoque ?? 50);
  const acabou = o.estoque === 0;
  return (
    <form className="pilha" style={{ gap: 20 }} onSubmit={(e) => {
      e.preventDefault();
      if (acabou) return;
      adicionar({ opcaoId: o.id, quantidade: Math.min(qtd, max), personalizacao: personalizavel ? texto.trim() : "" });
      setPosto(true);
    }}>
      <p className="preco">{reais(o.preco)}</p>
      {opcoes.length > 1 && (
        <fieldset>
          <legend className="rotulo" style={{ fontSize: "1rem" }}>Escolha a opção</legend>
          <div className="opcoes">
            {opcoes.map((x) => (
              <label key={x.id}>
                <input type="radio" name="opcao" checked={x.id === id} disabled={x.estoque === 0} onChange={() => { setId(x.id); setQtd(1); setPosto(false); }} />
                <span>{x.nome || "Padrão"}{x.estoque === 0 && " (esgotado)"}</span><span className="preco" style={{ fontSize: "1rem" }}>{reais(x.preco)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {personalizavel && (
        <div className="campo">
          <label htmlFor="personalizacao">Como você quer personalizar? (opcional)</label>
          <textarea id="personalizacao" maxLength={300} value={texto} onChange={(e) => { setTexto(e.target.value); setPosto(false); }} aria-describedby="dica-pers" />
          <span className="dica" id="dica-pers">Por exemplo, um nome ou as cores que prefere.</span>
        </div>
      )}
      <div className="linha">
        {!acabou && <Quantidade valor={qtd} max={max} mudar={(n) => { setQtd(n); setPosto(false); }} rotulo="Quantidade" />}
        <button className="btn" style={{ flex: "1 1 200px" }} disabled={acabou}>{acabou ? "Esgotado" : "Colocar no carrinho"}</button>
      </div>
      {o.estoque != null && o.estoque > 0 && o.estoque <= 3 && <p className="pequeno">{o.estoque === 1 ? "Última unidade em estoque." : `Restam ${o.estoque} unidades em estoque.`}</p>}
      <div role="status">{posto && <div className="aviso ok linha entre"><span>Está no seu carrinho.</span><Link className="btn menor" href="/carrinho">Ver carrinho</Link></div>}</div>
    </form>
  );
}
