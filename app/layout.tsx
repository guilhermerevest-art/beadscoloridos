import type { Metadata, Viewport } from "next";
import "./globals.css";
import { DESCRICAO_INICIO, LOJA, TITULO_INICIO } from "@/lib/seo";
import { urlSite } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(urlSite()),
  title: { default: TITULO_INICIO, template: `%s | ${LOJA}` },
  description: DESCRICAO_INICIO,
  openGraph: { type: "website", locale: "pt_BR", siteName: LOJA },
  twitter: { card: "summary_large_image" },
  robots: { "max-image-preview": "large" },
};
export const viewport: Viewport = { themeColor: "#ffc4dd" };

export default function Raiz({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
