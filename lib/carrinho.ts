"use client";
import { useSyncExternalStore } from "react";

export type Linha = { opcaoId: string; quantidade: number; personalizacao: string };
const CHAVE = "carrinho-v1";
const VAZIO: Linha[] = [];
let atual: Linha[] = VAZIO;
let bruto: string | null = null;
const ouvintes = new Set<() => void>();

function ler(): Linha[] {
  let t: string | null = null;
  try { t = localStorage.getItem(CHAVE); } catch { return atual; }
  if (t === bruto) return atual;
  bruto = t;
  try {
    const v: unknown = JSON.parse(t ?? "[]");
    atual = Array.isArray(v)
      ? v.filter((l) => l && typeof l.opcaoId === "string" && Number.isInteger(l.quantidade) && l.quantidade > 0)
          .map((l) => ({ opcaoId: l.opcaoId, quantidade: Math.min(50, l.quantidade), personalizacao: String(l.personalizacao ?? "").slice(0, 300) }))
      : VAZIO;
  } catch { atual = VAZIO; }
  return atual;
}
function gravar(l: Linha[]) {
  atual = l;
  bruto = JSON.stringify(l);
  try { localStorage.setItem(CHAVE, bruto); } catch { /* navegação privada: vale só nesta página */ }
  ouvintes.forEach((f) => f());
}
function assinar(f: () => void) {
  ouvintes.add(f);
  window.addEventListener("storage", f);
  return () => { ouvintes.delete(f); window.removeEventListener("storage", f); };
}
const mesma = (a: Linha, b: Pick<Linha, "opcaoId" | "personalizacao">) => a.opcaoId === b.opcaoId && a.personalizacao === b.personalizacao;

/** Nulo enquanto a página ainda não leu o navegador. */
export function useCarrinho(): Linha[] | null {
  return useSyncExternalStore<Linha[] | null>(assinar, ler, () => null);
}
export function adicionar(n: Linha) {
  const l = ler();
  const i = l.findIndex((x) => mesma(x, n));
  gravar(i < 0 ? [...l, n] : l.map((x, k) => (k === i ? { ...x, quantidade: Math.min(50, x.quantidade + n.quantidade) } : x)));
}
export function mudarQuantidade(a: Linha, quantidade: number) {
  gravar(quantidade < 1 ? ler().filter((x) => !mesma(x, a)) : ler().map((x) => (mesma(x, a) ? { ...x, quantidade: Math.min(50, quantidade) } : x)));
}
export function esvaziar() { gravar([]); }
