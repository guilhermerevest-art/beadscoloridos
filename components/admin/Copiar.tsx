"use client";
import { useState } from "react";

export function Copiar({ texto, children }: { texto: string; children: string }) {
  const [estado, setEstado] = useState<"" | "ok" | "erro">("");
  return (
    <span className="linha">
      <button type="button" className="btn claro menor" onClick={async () => {
        try { await navigator.clipboard.writeText(texto); setEstado("ok"); } catch { setEstado("erro"); }
        setTimeout(() => setEstado(""), 4000);
      }}>{children}</button>
      <span role="status" className="pequeno suave">{estado === "ok" ? "Copiado" : estado === "erro" ? "Não deu para copiar. Selecione o texto e copie." : ""}</span>
    </span>
  );
}
