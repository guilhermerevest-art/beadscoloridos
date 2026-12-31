import sharp from "sharp";
import { db } from "@/lib/db";

export async function GET(_: Request, { params }: { params: Promise<{ id: string; tamanho: string }> }) {
  const { id, tamanho } = await params;
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id) || !["p", "g", "c"].includes(tamanho)) return new Response("Não encontrada", { status: 404 });
  const sql = db();
  const [i] = await sql`select ${tamanho === "p" ? sql`pequena` : sql`grande`} as dados from imagens where id = ${id}`;
  if (!i) return new Response("Não encontrada", { status: 404 });
  // Nem todo aplicativo mostra WebP na prévia de links, então ela sai em JPEG.
  const jpeg = tamanho === "c";
  const dados = jpeg ? await sharp(i.dados).resize(1200, 1200, { fit: "contain", background: "#fff" }).flatten({ background: "#fff" }).jpeg({ quality: 80, mozjpeg: true }).toBuffer() : i.dados;
  return new Response(new Uint8Array(dados), {
    headers: { "Content-Type": jpeg ? "image/jpeg" : "image/webp", "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable" },
  });
}
