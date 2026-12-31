"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCarrinho } from "@/lib/carrinho";

export function Cabecalho({ nome }: { nome: string }) {
  const caminho = usePathname();
  const n = useCarrinho()?.reduce((s, l) => s + l.quantidade, 0) ?? 0;
  const item = (href: string, texto: string) => <Link href={href} aria-current={caminho.startsWith(href) ? "page" : undefined}>{texto}</Link>;
  return (
    <header className="topo">
      <a className="pular" href="#conteudo">Pular para o conteúdo</a>
      <div className="caixa topo-dentro">
        <Link href="/" className="marca">
          <svg viewBox="0 0 34 24" width="34" height="24" aria-hidden="true">
            {[["#e0182d", 6, 6], ["#ffd23f", 17, 6], ["#2f7be0", 28, 6], ["#2f9e4f", 11.5, 17], ["#ff8a1f", 22.5, 17]].map(([c, x, y]) => <circle key={String(c)} cx={x} cy={y} r="3.6" fill="none" stroke={String(c)} strokeWidth="3.6" />)}
          </svg>
          <span>{nome}</span>
        </Link>
        <nav aria-label="Principal">
          {item("/produtos", "Produtos")}
          {item("/acompanhar", "Meu pedido")}
          <Link href="/carrinho" className="ir-carrinho" aria-current={caminho === "/carrinho" ? "page" : undefined}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M5 8h14l-1.2 12H6.2z" /><path d="M8.5 8a3.5 3.5 0 0 1 7 0" strokeLinecap="round" /></svg>
            <span className="txt-carrinho">Carrinho</span>
            {n > 0 && <><b aria-hidden="true">{n}</b><span className="so-leitor">, {n} {n === 1 ? "item" : "itens"}</span></>}
          </Link>
        </nav>
      </div>
    </header>
  );
}
