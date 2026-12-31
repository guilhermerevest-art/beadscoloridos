import type { z } from "zod";

/** Resposta padrão das ações do painel. */
export type Estado = { ok?: string; erro?: string; campos?: Record<string, string> };
export const SEM_ESTADO: Estado = {};

export function errosDe(erro: z.ZodError, geral = "Confira os campos destacados."): Estado {
  const campos: Record<string, string> = {};
  for (const i of erro.issues) campos[i.path.map(String).join(".") || "geral"] ??= i.message;
  return { erro: campos.geral ?? geral, campos };
}
