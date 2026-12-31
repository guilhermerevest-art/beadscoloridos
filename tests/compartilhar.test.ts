import { expect, it } from "vitest";
import { linkFacebook, linkWhatsApp } from "@/lib/compartilhar";

const url = "https://loja.test/produtos/coracao";
it("leva nome e endereço da peça para o WhatsApp", () => {
  expect(new URL(linkWhatsApp("Coração & flor em hama beads", url)).searchParams.get("text")).toBe(`Olha que legal: Coração & flor em hama beads, da Beads Coloridos\n${url}`);
});
it("leva o endereço da peça para o Facebook", () => expect(new URL(linkFacebook(url)).searchParams.get("u")).toBe(url));
