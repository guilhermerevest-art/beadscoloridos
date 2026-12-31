/** Todo valor é guardado em centavos inteiros. */
export function reais(centavos: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(centavos / 100);
}

/** Lê "1.234,56", "1234.56" ou "R$ 12" e devolve centavos; nulo se não for um valor válido. */
export function lerReais(texto: string): number | null {
  let t = texto.replace(/[R$\s\u00a0]/g, "");
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(t)) return null;
  const [i, d = ""] = t.split(".");
  return Number(i) * 100 + Number(d.padEnd(2, "0"));
}

/** 1990 -> "19,90", para preencher campos de formulário. */
export function paraCampo(centavos: number | null | undefined): string {
  return centavos == null ? "" : (centavos / 100).toFixed(2).replace(".", ",");
}
