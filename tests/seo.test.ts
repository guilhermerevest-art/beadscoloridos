import { describe, expect, it } from "vitest";
import type { Produto } from "@/lib/catalogo";
import { comMaterial, dadosProduto, descricaoProduto, resumir, textoCategoria } from "@/lib/seo";

const p = {
  id: "1", nome: "Stitch", slug: "stitch", descricao: "Stitch sentado, em azul. Peça montada à mão. A imagem é ilustrativa: o desenho final pode variar.", medidas: "",
  categoria_id: "c", categoria_nome: "Personagens", categoria_slug: "personagens", ativo: true, destaque: true, personalizavel: false, prazo_dias: 0,
  opcoes: [{ id: "o", nome: "", preco: 990, estoque: 3 }], imagens: [{ id: "i", alt: "" }], atualizado_em: new Date(),
} satisfies Produto;

describe("SEO", () => {
  it("cita o material uma vez só", () => {
    expect(comMaterial("Stitch")).toBe("Stitch em hama beads");
    expect(comMaterial("Gato em Hama Beads")).toBe("Gato em Hama Beads");
  });
  it("corta em palavra inteira", () => expect(resumir("uma peça muito colorida", 15)).toBe("uma peça muito…"));
  it("prefere terminar no fim de uma frase", () => expect(resumir("Gato de olhos verdes. Peça montada à mão.", 32)).toBe("Gato de olhos verdes."));
  it("descreve a peça com preço e cabe no Google", () => {
    expect(descricaoProduto(p)).toBe("Stitch sentado, em azul. Peça montada à mão. R$ 9,90, pronta entrega. Pague com Pix.");
    expect(descricaoProduto({ ...p, descricao: "palavra ".repeat(60) }).length).toBeLessThanOrEqual(155);
  });
  it("publica preço e estoque nos dados estruturados", () => {
    const base = "https://loja.test";
    expect(dadosProduto(p, base).offers).toMatchObject({ "@type": "Offer", price: "9.90", availability: "https://schema.org/InStock" });
    expect(dadosProduto({ ...p, opcoes: [{ ...p.opcoes[0]!, estoque: 0 }] }, base).offers.availability).toContain("OutOfStock");
    const duas = [{ ...p.opcoes[0]!, estoque: 0 }, { id: "x", nome: "G", preco: 2000, estoque: null }];
    expect(dadosProduto({ ...p, opcoes: duas }, base).offers).toMatchObject({ "@type": "AggregateOffer", lowPrice: "9.90", highPrice: "20.00", availability: "https://schema.org/MadeToOrder" });
  });
  it("tem texto para categoria nova", () => expect(textoCategoria({ nome: "Natal", slug: "natal" })).toMatch(/^Natal em hama beads/));
});
