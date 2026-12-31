"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";

/** Botão que só mostra a ação de verdade depois de um segundo toque, sem janela do navegador. */
export function Confirmar({ botao, className = "btn perigo menor", rotuloAcessivel, children }: { botao: ReactNode; className?: string; rotuloAcessivel?: string; children: ReactNode }) {
  const [aberto, setAberto] = useState(false);
  const abrir = useRef<HTMLButtonElement>(null);
  const painel = useRef<HTMLDivElement>(null);
  const mexeu = useRef(false);
  useEffect(() => {
    if (!mexeu.current) return;
    (aberto ? painel.current : abrir.current)?.focus();
  }, [aberto]);
  const mudar = (v: boolean) => { mexeu.current = true; setAberto(v); };
  if (!aberto) return <button type="button" ref={abrir} className={className} aria-label={rotuloAcessivel} onClick={() => mudar(true)}>{botao}</button>;
  return (
    <div className="confirmar pilha" ref={painel} tabIndex={-1} role="group" aria-label="Confirmação" onKeyDown={(e) => { if (e.key === "Escape") mudar(false); }}>
      {children}
      <button type="button" className="btn claro menor" onClick={() => mudar(false)}>Não, voltar</button>
    </div>
  );
}
