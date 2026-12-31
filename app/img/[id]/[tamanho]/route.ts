import { db } from "@/lib/db";

export async function GET(_: Request, { params }: { params: Promise<{ id: string; tamanho: string }> }) {
  const { id, tamanho } = await params;
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id) || !["p", "g"].includes(tamanho)) return new Response("Não encontrada", { status: 404 });
  const sql = db();
  const [i] = await sql`select ${tamanho === "g" ? sql`grande` : sql`pequena`} as dados from imagens where id = ${id}`;
  if (!i) return new Response("Não encontrada", { status: 404 });
  return new Response(new Uint8Array(i.dados), {
    headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable" },
  });
}
