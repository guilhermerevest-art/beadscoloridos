"use client";
export default function Erro({ retry }: { error: unknown; retry: () => void }) {
  return <main className="caixa secao pilha" style={{ justifyItems: "start" }}><h1>Algo não funcionou</h1><p>Não conseguimos carregar esta página agora. Tente de novo em alguns instantes.</p><button className="btn" onClick={() => retry()}>Tentar de novo</button></main>;
}
