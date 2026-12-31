import { describe, expect, it } from "vitest";
import { lerReais, paraCampo } from "@/lib/dinheiro";
import { calcularFrete, regiaoDoCep } from "@/lib/frete";
import { crc16, gerarPix, normalizarChave } from "@/lib/pix";
import { conferirSenha, criarHash } from "@/lib/senha";

describe("Pix", () => {
  it("reproduz o exemplo do manual do Banco Central", () => {
    expect(gerarPix({ chave: "123e4567-e12b-12d1-a456-426655440000", nome: "Fulano de Tal", cidade: "BRASILIA" }))
      .toBe("00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D");
  });
  it("inclui valor e identificação, sem acentos", () => {
    const p = gerarPix({ chave: "a@b.co", nome: "José da Conceição Albuquerque", cidade: "São João del-Rei MG", centavos: 1990, txid: "PEDIDO1001" });
    expect(p).toContain("540519.90");
    expect(p).toContain("5925Jose da Conceicao Albuque");
    expect(p).toContain("0510PEDIDO1001");
    expect(p.slice(-4)).toBe(crc16(p.slice(0, -4)));
  });
  it("valida as chaves", () => {
    expect(normalizarChave("cpf", "529.982.247-25")).toBe("52998224725");
    expect(normalizarChave("cpf", "529.982.247-24")).toBeNull();
    expect(normalizarChave("cnpj", "11.222.333/0001-81")).toBe("11222333000181");
    expect(normalizarChave("cnpj", "12.ABC.345/01DE-35")).toBe("12ABC34501DE35");
    expect(normalizarChave("telefone", "(34) 99999-1234")).toBe("+5534999991234");
    expect(normalizarChave("aleatoria", "x")).toBeNull();
  });
});

it("lê valores em reais", () => {
  expect(["19,90", "R$ 1.234,56", "12", "0,5", "1.500", "19.9"].map(lerReais)).toEqual([1990, 123456, 1200, 50, 150000, 1990]);
  expect(["", "abc", "-5", "1,234"].map(lerReais)).toEqual([null, null, null, null]);
  expect(paraCampo(1990)).toBe("19,90");
});

it("calcula o frete pela faixa do CEP", () => {
  expect(["01310-100", "38400-000", "40010-000", "69005-000", "76801-000", "77001-000", "70040-000", "78005-000", "80010-000", "123"].map(regiaoDoCep))
    .toEqual(["SE", "SE", "NE", "N", "N", "N", "CO", "CO", "S", null]);
  const r = { frete: { N: null, NE: 3000, CO: 2500, SE: 1800, S: 2200 }, freteGratisAcima: 15000 };
  expect(calcularFrete(r, "01310100", 14999)).toBe(1800);
  expect(calcularFrete(r, "01310100", 15000)).toBe(0);
  expect(calcularFrete(r, "69005000", 99999)).toBeNull();
});

it("guarda a senha com hash", async () => {
  const h = await criarHash("senha-segura-1");
  expect(h).not.toContain("senha");
  expect(await conferirSenha("senha-segura-1", h)).toBe(true);
  expect(await conferirSenha("senha-segura-2", h)).toBe(false);
});
