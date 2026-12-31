"use client";
import { useCallback, useEffect, useState } from "react";
import { cotarCarrinho, type Cotacao } from "@/app/(loja)/acoes";
import { useCarrinho, type Linha } from "@/lib/carrinho";

export type LinhaCotada = Linha & { c: Cotacao["itens"][number] | undefined; problema: string };

/** Junta o carrinho do navegador com preços e estoque atuais do servidor. */
export function useCotacao() {
  const carrinho = useCarrinho();
  const [cotacao, setCotacao] = useState<Cotacao | null>(null);
  const [falhou, setFalhou] = useState(false);
  const [vez, setVez] = useState(0);
  const ids = carrinho ? [...new Set(carrinho.map((l) => l.opcaoId))].sort().join(",") : null;
  useEffect(() => {
    if (ids === null) return;
    let vale = true;
    cotarCarrinho(ids ? ids.split(",") : []).then((r) => { if (vale) { setCotacao(r); setFalhou(false); } }, () => { if (vale) setFalhou(true); });
    return () => { vale = false; };
  }, [ids, vez]);
  const recarregar = useCallback(() => setVez((v) => v + 1), []);
  const pronto = carrinho && cotacao;
  const linhas: LinhaCotada[] = !pronto ? [] : carrinho.map((l) => {
    const c = cotacao.itens.find((i) => i.opcaoId === l.opcaoId);
    const pedidas = carrinho.filter((x) => x.opcaoId === l.opcaoId).reduce((s, x) => s + x.quantidade, 0);
    const problema = !c || !c.disponivel ? "Esta peça não está mais disponível. Remova para continuar."
      : c.estoque != null && c.estoque < pedidas ? (c.estoque === 1 ? "Só resta 1 unidade. Diminua a quantidade." : `Só restam ${c.estoque} unidades. Diminua a quantidade.`) : "";
    return { ...l, c, problema };
  });
  return { carrinho, cotacao, linhas, falhou, recarregar, subtotal: linhas.reduce((s, l) => s + (l.c?.disponivel ? l.c.preco * l.quantidade : 0), 0), temProblema: linhas.some((l) => l.problema) };
}
