import { svgDesenho, type Desenho } from "./desenhos";

/** Ilustrações das páginas da loja, servidas em /desenho/[nome] para não pesar no HTML. */
export const ILUSTRACOES = {
  tucano: { margem: 1 },
  coracao: { pino: "#f3c9dc" },
  cacto: { pino: "#f3c9dc" },
  estrela: { pino: "#f3c9dc" },
  arcoiris: { pino: "#e0b41f", margem: 0 },
} satisfies Partial<Record<Desenho, { pino?: string; margem?: number }>>;
export type Ilustracao = keyof typeof ILUSTRACOES;

export const svgIlustracao = (nome: string): string | null =>
  Object.hasOwn(ILUSTRACOES, nome) ? svgDesenho(nome as Ilustracao, ILUSTRACOES[nome as Ilustracao]) : null;
