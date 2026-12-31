import type { MetadataRoute } from "next";
import { listarVitrine } from "@/lib/catalogo";
import { urlSite } from "@/lib/site";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const u = urlSite();
  return [{ url: u }, { url: `${u}/produtos` }, { url: `${u}/trocas` }, { url: `${u}/privacidade` }, ...(await listarVitrine()).map((p) => ({ url: `${u}/produtos/${p.slug}` }))];
}
