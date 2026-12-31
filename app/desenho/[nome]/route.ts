import { ILUSTRACOES, svgIlustracao } from "@/lib/ilustracoes";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(ILUSTRACOES).map((nome) => ({ nome }));

export async function GET(_: Request, { params }: { params: Promise<{ nome: string }> }) {
  const svg = svgIlustracao((await params).nome);
  return svg ? new Response(svg, { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=86400" } }) : new Response("Não encontrado", { status: 404 });
}
