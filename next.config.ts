import type { NextConfig } from "next";
import { urlSite } from "./lib/site";

const dev = process.env.NODE_ENV === "development";
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self' https://viacep.com.br",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const config: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["sharp", "postgres"],
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  // O endereço da Vercel leva ao endereço oficial, para o Google não ver duas lojas iguais.
  // Painel e API ficam de fora: tarefas agendadas não seguem redirecionamento.
  async redirects() {
    const u = urlSite();
    if (process.env.VERCEL_ENV !== "production" || u.endsWith(".vercel.app")) return [];
    return [{ source: "/:path((?!admin|api|_next).*)", has: [{ type: "host", value: "beadscoloridos.vercel.app" }], destination: `${u}/:path`, permanent: true }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      // O endereço do pedido funciona como senha: nunca sai para outros sites.
      { source: "/pedido/:path*", headers: [{ key: "Referrer-Policy", value: "no-referrer" }, { key: "X-Robots-Tag", value: "noindex" }] },
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
    ];
  },
};
export default config;
