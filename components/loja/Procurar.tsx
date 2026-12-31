"use client";
import { useActionState } from "react";
import { procurarPedido } from "@/app/(loja)/acoes";
export function Procurar() {
  const [r, acao, ocupado] = useActionState(procurarPedido, null);
  return (
    <form action={acao} className="pilha" key={r ? `${r.numero}${r.email}` : "novo"}>
      <div className="campo"><label htmlFor="numero">Número do pedido</label><input id="numero" name="numero" inputMode="numeric" required defaultValue={r?.numero} /></div>
      <div className="campo"><label htmlFor="email">E-mail</label><input id="email" name="email" type="email" autoComplete="email" required defaultValue={r?.email} /></div>
      {r?.erro && <p className="aviso mal" role="alert">{r.erro}</p>}
      <button className="btn" disabled={ocupado}>{ocupado ? "Procurando…" : "Ver pedido"}</button>
    </form>
  );
}
