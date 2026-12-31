import type { Produto } from "./catalogo";
import { reais } from "./dinheiro";

export const LOJA = "Beads Coloridos";
export const TITULO_INICIO = "Hama beads prontos: peças artesanais feitas à mão | Beads Coloridos";
export const DESCRICAO_INICIO = "Personagens, animais, letras, chaveiros e ímãs em hama beads, montados à mão. Escolha sua peça, compre online sem criar conta e pague com Pix.";

/** O Next troca o bloco openGraph inteiro em cada página, então os campos da loja vão sempre junto. */
export const previa = (o: { title: string; description: string; url: string; imagem?: string }) => ({
  type: "website" as const, locale: "pt_BR", siteName: LOJA, title: o.title, description: o.description, url: o.url,
  images: [o.imagem ? { url: o.imagem, width: 1200, height: 1200, alt: o.title } : { url: "/opengraph-image.png", width: 1200, height: 630, alt: LOJA }],
});

/** "Stitch" vira "Stitch em hama beads"; nomes que já citam o material ficam como estão. */
export const comMaterial = (nome: string) => (/\bbeads?\b/i.test(nome) ? nome : `${nome} em hama beads`);

/** Corta no fim de uma frase ou, se ela for longa demais, em palavra inteira. */
export function resumir(texto: string, max: number): string {
  const t = texto.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const corte = t.slice(0, max);
  const frase = corte.lastIndexOf(". ");
  if (frase > max / 2) return corte.slice(0, frase + 1);
  return `${corte.slice(0, Math.max(corte.lastIndexOf(" "), 1)).replace(/[\s.,;:]+$/, "")}…`;
}

type ParaResumo = Pick<Produto, "nome" | "descricao" | "opcoes" | "prazo_dias">;
export function descricaoProduto(p: ParaResumo): string {
  const precos = p.opcoes.map((o) => o.preco);
  const min = Math.min(...precos);
  const pronta = p.prazo_dias === 0 && p.opcoes.some((o) => (o.estoque ?? 0) > 0);
  const fim = `${Math.max(...precos) > min ? "A partir de " : ""}${reais(min).replace(/\s/g, " ")}${pronta ? ", pronta entrega" : ""}. Pague com Pix.`;
  const texto = p.descricao.replace(/\s*A imagem é ilustrativa[^.]*\./g, "") || `${comMaterial(p.nome)}, peça artesanal montada à mão.`;
  return `${resumir(texto, 154 - fim.length)} ${fim}`;
}

/** Texto de abertura de cada categoria. Categoria nova, criada no painel, usa o texto geral. */
const CATEGORIAS: Record<string, string> = {
  personagens: "Personagens de desenhos, filmes e quadrinhos em hama beads, montados à mão, conta por conta. Um presente diferente para quem é fã.",
  "escudos-de-times": "Escudos de times de futebol em hama beads, montados à mão, conta por conta. Uma lembrança para quem torce de verdade.",
  animais: "Bichinhos em hama beads: gato, cachorro, sapo, vaca e outros animais em pixel art, montados à mão, conta por conta.",
  games: "Peças de videogame em hama beads, em estilo pixel art, montadas à mão para quem gosta de jogar.",
  enfeites: "Enfeites em hama beads para colorir a casa ou o quarto, montados à mão, conta por conta.",
  letras: "Letras do alfabeto em hama beads, de A a Z, em preto e branco. Junte várias para formar um nome, uma sigla ou uma palavra.",
  chaveiros: "Chaveiros em hama beads feitos à mão, coloridos e leves, para as chaves, a mochila ou para presentear.",
  imas: "Ímãs em hama beads feitos à mão, para enfeitar a geladeira ou o mural.",
};
export const textoCategoria = (c: { nome: string; slug: string }) =>
  CATEGORIAS[c.slug] ?? `${comMaterial(c.nome)}: peças artesanais montadas à mão, conta por conta.`;

// ---- Dados estruturados (schema.org) ----
export function trilha(base: string, itens: [nome: string, caminho: string][]) {
  return {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: itens.map(([name, caminho], i) => ({ "@type": "ListItem", position: i + 1, name, item: base + caminho })),
  };
}

export function dadosProduto(p: Produto, base: string) {
  const url = `${base}/produtos/${p.slug}`;
  const disponivel = (estoque: number | null) => `https://schema.org/${estoque === 0 ? "OutOfStock" : estoque === null ? "MadeToOrder" : "InStock"}`;
  const comum = {
    priceCurrency: "BRL", url, itemCondition: "https://schema.org/NewCondition", seller: { "@id": `${base}/#loja` },
    // O mesmo prazo da página de trocas.
    hasMerchantReturnPolicy: { "@type": "MerchantReturnPolicy", applicableCountry: "BR", returnPolicyCountry: "BR", returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow", merchantReturnDays: 7, merchantReturnLink: `${base}/trocas` },
  };
  const precos = p.opcoes.map((o) => o.preco);
  const melhor = p.opcoes.find((o) => (o.estoque ?? 0) > 0) ?? p.opcoes.find((o) => o.estoque === null) ?? p.opcoes[0]!;
  const valor = (centavos: number) => (centavos / 100).toFixed(2);
  return {
    "@context": "https://schema.org", "@type": "Product", "@id": `${url}#produto`, name: comMaterial(p.nome), description: p.descricao || descricaoProduto(p), sku: p.slug, url,
    image: p.imagens.map((i) => `${base}/img/${i.id}/g`),
    brand: { "@type": "Brand", name: LOJA }, material: "Hama beads",
    ...(p.categoria_nome && { category: p.categoria_nome }),
    // O Google só mostra a peça nas listas de compras com "Offer"; várias opções de preço viram "AggregateOffer".
    offers: p.opcoes.length === 1
      ? { "@type": "Offer", price: valor(precos[0]!), availability: disponivel(melhor.estoque), ...comum }
      : { "@type": "AggregateOffer", lowPrice: valor(Math.min(...precos)), highPrice: valor(Math.max(...precos)), offerCount: precos.length, availability: disponivel(melhor.estoque), ...comum },
  };
}

export function dadosLoja(base: string, c: { nomeLoja: string; whatsapp: string; instagram: string }) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "OnlineStore", "@id": `${base}/#loja`, name: c.nomeLoja, url: `${base}/`, logo: `${base}/apple-icon.png`, description: DESCRICAO_INICIO,
        ...(c.whatsapp && { contactPoint: { "@type": "ContactPoint", contactType: "customer service", telephone: `+55${c.whatsapp.replace(/\D/g, "")}`, availableLanguage: "pt-BR" } }),
        ...(c.instagram && { sameAs: [`https://instagram.com/${encodeURIComponent(c.instagram)}`] }),
      },
      { "@type": "WebSite", "@id": `${base}/#site`, name: c.nomeLoja, url: `${base}/`, inLanguage: "pt-BR", publisher: { "@id": `${base}/#loja` } },
    ],
  };
}
