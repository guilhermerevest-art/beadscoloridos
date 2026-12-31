"use client";
import { useEffect } from "react";

export default function Erro({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="pilha estreito">
      <h1>Algo deu errado</h1>
      <p>Não conseguimos carregar esta página. Confira sua internet e tente de novo. Seus pedidos e produtos continuam guardados.</p>
      <div><button type="button" className="btn" onClick={() => retry()}>Tentar de novo</button></div>
    </div>
  );
}
