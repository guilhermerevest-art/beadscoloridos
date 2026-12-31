export const REGIOES = { N: "Norte", NE: "Nordeste", CO: "Centro-Oeste", SE: "Sudeste", S: "Sul" } as const;
export type Regiao = keyof typeof REGIOES;
export const UFS = ["AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"] as const;

/** A região vem do CEP (faixas dos Correios), não do estado digitado, para o frete não depender do cliente. */
export function regiaoDoCep(cep: string): Regiao | null {
  const c = cep.replace(/\D/g, "");
  if (c.length !== 8 || Number(c) < 1000000) return null;
  const p3 = Number(c.slice(0, 3));
  const p2 = Number(c.slice(0, 2));
  if (p2 <= 39) return "SE";
  if (p2 <= 65) return "NE";
  if (p2 <= 69) return "N";
  if (p2 === 77 || p3 === 768 || p3 === 769) return "N";
  if (p2 <= 79) return "CO";
  return "S";
}

export type RegrasFrete = { frete: Record<Regiao, number | null>; freteGratisAcima: number | null };

/** Centavos do frete, ou nulo quando a loja ainda não atende a região. */
export function calcularFrete(r: RegrasFrete, cep: string, subtotal: number): number | null {
  const regiao = regiaoDoCep(cep);
  if (!regiao) return null;
  const base = r.frete[regiao];
  if (base == null) return null;
  return r.freteGratisAcima != null && subtotal >= r.freteGratisAcima ? 0 : base;
}
