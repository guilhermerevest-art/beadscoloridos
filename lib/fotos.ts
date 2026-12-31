import "server-only";
import sharp from "sharp";
import { db } from "./db";

export const MAX_FOTOS = 8;

/** Reprocessa a foto (remove localização e metadados) e guarda dois tamanhos em WebP. */
export async function guardarFoto(produtoId: string, arquivo: Buffer, alt = ""): Promise<string | null> {
  let grande: Buffer, pequena: Buffer;
  try {
    const base = sharp(arquivo, { limitInputPixels: 50_000_000 }).rotate();
    const meta = await base.metadata();
    if (!["jpeg", "png", "webp"].includes(meta.format ?? "")) return "Envie a foto em JPG, PNG ou WebP.";
    grande = await base.clone().resize(1200, 1200, { fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
    pequena = await base.clone().resize(560, 560, { fit: "inside", withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
  } catch {
    return "Não foi possível ler essa foto. Tente outra.";
  }
  return db().begin(async (tx) => {
    const [p] = await tx`select id from produtos where id = ${produtoId} for update`;
    if (!p) return "Produto não encontrado.";
    const [n] = await tx`select count(*)::int as n, coalesce(max(posicao), -1) + 1 as prox from imagens where produto_id = ${produtoId}`;
    if (n!.n >= MAX_FOTOS) return `Cada produto pode ter até ${MAX_FOTOS} fotos.`;
    await tx`insert into imagens (produto_id, alt, posicao, grande, pequena) values (${produtoId}, ${alt.slice(0, 160)}, ${n!.prox}, ${grande}, ${pequena})`;
    return null;
  });
}
