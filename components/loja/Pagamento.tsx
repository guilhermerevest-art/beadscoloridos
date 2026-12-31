"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { jaPaguei } from "@/app/(loja)/acoes";

export function Copiar({ codigo }: { codigo: string }) {
  const [msg, setMsg] = useState("");
  const area = useRef<HTMLTextAreaElement>(null);
  async function copiar() {
    try { await navigator.clipboard.writeText(codigo); setMsg("Código copiado. Cole no aplicativo do seu banco."); }
    catch { area.current?.select(); setMsg("Selecionamos o código. Agora copie e cole no aplicativo do banco."); }
  }
  return (
    <div className="campo">
      <label htmlFor="pix-codigo">Pix copia e cola</label>
      <textarea id="pix-codigo" ref={area} readOnly value={codigo} onFocus={(e) => e.target.select()} />
      <button type="button" className="btn" onClick={copiar}>Copiar código Pix</button>
      <span role="status" className="pequeno">{msg}</span>
    </div>
  );
}

export function JaPaguei({ token }: { token: string }) {
  const [erro, setErro] = useState("");
  const [ocupado, iniciar] = useTransition();
  const router = useRouter();
  return (
    <div>
      <button className="btn claro" disabled={ocupado} onClick={() => iniciar(async () => {
        try { setErro((await jaPaguei(token)) ?? ""); router.refresh(); } catch { setErro("Não conseguimos avisar a loja. Tente de novo."); }
      })}>{ocupado ? "Avisando…" : "Já paguei"}</button>
      {erro && <p className="erro" role="alert">{erro}</p>}
    </div>
  );
}

/** Atualiza a página enquanto a pessoa espera a confirmação, só com a aba visível. */
export function AtualizarSozinho() {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => { if (!document.hidden) router.refresh(); }, 30_000);
    return () => clearInterval(t);
  }, [router]);
  return null;
}
