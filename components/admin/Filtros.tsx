"use client";
import { useEffect, useRef, type ReactNode } from "react";

/** Faixa de filtros que rola de lado no celular e já abre mostrando o filtro escolhido. */
export function Filtros({ atual, children }: { atual: string; children: ReactNode }) {
  const ref = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const ul = ref.current, a = ul?.querySelector<HTMLElement>("[aria-current]");
    if (ul && a) ul.scrollLeft += a.getBoundingClientRect().left - ul.getBoundingClientRect().left - 60;
  }, [atual]);
  return <ul className="filtros" ref={ref}>{children}</ul>;
}
