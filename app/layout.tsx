import type { Metadata, Viewport } from "next";
import "./globals.css";
import { urlSite } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(urlSite()),
  title: { default: "Beads Coloridos | Peças artesanais em hama beads", template: "%s | Beads Coloridos" },
  description: "Chaveiros, ímãs, quadros e enfeites feitos à mão com hama beads. Compre online e pague com Pix.",
  openGraph: { type: "website", locale: "pt_BR", siteName: "Beads Coloridos" },
};
export const viewport: Viewport = { themeColor: "#ffc4dd" };

export default function Raiz({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
