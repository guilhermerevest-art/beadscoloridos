// Usa um banco de teste separado: TESTE_DATABASE_URL=postgresql://... npm test
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { processarAvisos } from "@/lib/avisos";
import { salvarConfig } from "@/lib/config";
import { criarPedido, expirarVencidos, informarPagamento, mudarStatus, pedidoPorToken } from "@/lib/pedidos";

const url = process.env.TESTE_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe.skipIf(!url)("pedidos", () => {
  let limitada = "", encomenda = "";
  const recebidas: { url: string; chave: unknown; corpo: any }[] = [];
  let falhar = false;
  const api = createServer((q, r) => {
    let t = ""; q.on("data", (d) => (t += d)); q.on("end", () => { recebidas.push({ url: q.url!, chave: q.headers.apikey, corpo: JSON.parse(t) }); r.statusCode = falhar ? 500 : 201; r.end("{}"); });
  });
  beforeAll(async () => { await new Promise<void>((ok) => api.listen(0, "127.0.0.1", ok)); });
  afterAll(async () => { api.close(); await db().end(); });

  beforeEach(async () => {
    const sql = db();
    await sql`truncate pedidos, produtos, categorias cascade`;
    await sql`update configuracoes set dados = '{}'`;
    recebidas.length = 0; falhar = false;
    await salvarConfig({ pixTipo: "email", pixChave: "loja@teste.com", pixNome: "Loja", pixCidade: "Uberaba", whatsapp: "34999990000", retiradaAtiva: true, frete: { N: null, NE: 3000, CO: 2500, SE: 1800, S: 2200 },
      evolutionUrl: `http://127.0.0.1:${(api.address() as any).port}`, evolutionInstancia: "loja", evolutionChave: "k", whatsappConectado: true });
    const [p] = await sql`insert into produtos (nome, slug, ativo) values ('Coração', 'coracao', true) returning id`;
    limitada = (await sql`insert into opcoes (produto_id, nome, preco, estoque) values (${p!.id}, 'Vermelho', 1490, 3) returning id`)[0]!.id;
    encomenda = (await sql`insert into opcoes (produto_id, nome, preco) values (${p!.id}, 'Outra cor', 2000) returning id`)[0]!.id;
  });

  const pedido = (extra: object = {}) => ({
    chaveEnvio: randomUUID(), itens: [{ opcaoId: limitada, quantidade: 2, personalizacao: "" }], totalEsperado: 2980 + 1800,
    nome: "Ana Souza", email: "ANA@teste.com", telefone: "(34) 98888-7777", entrega: "envio",
    endereco: { cep: "38400-100", rua: "Rua A", numero: "10", complemento: "", bairro: "Centro", cidade: "Uberlândia", uf: "MG" }, ...extra,
  });
  const estoque = async () => (await db()`select estoque from opcoes where id = ${limitada}`)[0]!.estoque;
  const criar = async (extra: object = {}) => {
    const r = await criarPedido(pedido(extra));
    if (!r.ok) throw new Error(r.erro);
    return (await pedidoPorToken(r.token))!;
  };

  it("cria o pedido, baixa o estoque e coloca o valor no Pix", async () => {
    const p = await criar();
    expect(p).toMatchObject({ status: "aguardando_pagamento", total: 4780, frete: 1800, cliente_email: "ana@teste.com", cliente_telefone: "34988887777" });
    expect(p.pix_codigo).toContain("540547.80");
    expect(await estoque()).toBe(1);
  });
  it("não duplica no clique duplo", async () => {
    const d = pedido();
    const [a, b] = await Promise.all([criarPedido(d), criarPedido(d)]);
    expect(a).toEqual(b);
    expect(await estoque()).toBe(1);
  });
  it("não vende mais do que tem em compras simultâneas", async () => {
    const rs = await Promise.all([1, 2, 3, 4].map(() => criarPedido(pedido())));
    expect(rs.filter((r) => r.ok)).toHaveLength(1);
    expect(await estoque()).toBe(1);
  });
  it("soma linhas repetidas do mesmo item ao conferir o estoque", async () => {
    const r = await criarPedido(pedido({ itens: [{ opcaoId: limitada, quantidade: 2, personalizacao: "A" }, { opcaoId: limitada, quantidade: 2, personalizacao: "B" }], totalEsperado: 1490 * 4 + 1800 }));
    expect(r.ok).toBe(false);
    expect(await estoque()).toBe(3);
  });
  it("recusa preço adulterado, quantidade inválida, CEP não atendido e produto fora do ar", async () => {
    expect(await criarPedido(pedido({ totalEsperado: 100 }))).toMatchObject({ ok: false });
    expect(await criarPedido(pedido({ itens: [{ opcaoId: limitada, quantidade: -1 }] }))).toMatchObject({ ok: false });
    expect(await criarPedido(pedido({ endereco: { ...pedido().endereco, cep: "69005000" } }))).toMatchObject({ ok: false });
    await db()`update produtos set ativo = false`;
    expect(await criarPedido(pedido())).toMatchObject({ ok: false });
    expect(await estoque()).toBe(3);
  });
  it("não aceita pedido sem Pix configurado", async () => {
    await salvarConfig({ pixChave: "" });
    expect(await criarPedido(pedido())).toMatchObject({ ok: false });
  });
  it("retirada não cobra frete e encomenda não mexe em estoque", async () => {
    const p = await criar({ entrega: "retirada", endereco: null, itens: [{ opcaoId: encomenda, quantidade: 5, personalizacao: "" }], totalEsperado: 10000 });
    expect(p).toMatchObject({ frete: 0, total: 10000, endereco: null });
  });
  it("expira sem pagamento e devolve o estoque uma vez", async () => {
    const p = await criar();
    await db()`update pedidos set expira_em = now() - interval '1 minute' where id = ${p.id}`;
    await Promise.all([expirarVencidos(), expirarVencidos()]);
    expect((await pedidoPorToken(p.token))!.status).toBe("cancelado");
    expect(await estoque()).toBe(3);
    expect(await informarPagamento(p.token)).toBeTruthy();
  });
  it("quem avisou que pagou não expira; a loja confirma e segue as etapas", async () => {
    const p = await criar();
    expect(await informarPagamento(p.token)).toBeNull();
    await db()`update pedidos set expira_em = now() - interval '1 minute'`;
    await expirarVencidos();
    expect(await mudarStatus(p.id, "em_conferencia", "enviado")).toBeTruthy();
    expect(await mudarStatus(p.id, "em_conferencia", "pago")).toBeNull();
    expect(await mudarStatus(p.id, "em_conferencia", "pago")).toMatch(/outra tela/);
    expect(await mudarStatus(p.id, "pago", "enviado", { rastreio: "AA123BR" })).toBeNull();
    expect((await pedidoPorToken(p.token))!).toMatchObject({ status: "enviado", rastreio: "AA123BR" });
  });
  it("reativar um cancelado exige estoque", async () => {
    const a = await criar();
    await mudarStatus(a.id, "aguardando_pagamento", "cancelado");
    expect(await estoque()).toBe(3);
    await criar();
    expect(await mudarStatus(a.id, "cancelado", "pago")).toMatch(/estoque/);
    await db()`update opcoes set estoque = 2 where id = ${limitada}`;
    expect(await mudarStatus(a.id, "cancelado", "pago")).toBeNull();
    expect(await estoque()).toBe(0);
  });
  it("envia cada aviso uma vez, mesmo com dois processos, e tenta de novo quando falha", async () => {
    await criar();
    falhar = true;
    await processarAvisos();
    expect((await db()`select situacao, tentativas from avisos`).every((a) => a.situacao === "pendente" && a.tentativas === 1)).toBe(true);
    falhar = false; recebidas.length = 0;
    await db()`update avisos set proxima_em = now()`;
    await Promise.all([processarAvisos(), processarAvisos()]);
    expect(recebidas.map((r) => r.corpo.number).sort()).toEqual(["5534988887777", "5534999990000"]);
    expect(recebidas[0]).toMatchObject({ url: "/message/sendText/loja", chave: "k" });
  });
  it("sem WhatsApp conectado o pedido funciona e nada entra na fila", async () => {
    await salvarConfig({ whatsappConectado: false });
    await criar();
    expect(await db()`select 1 from avisos`).toHaveLength(0);
  });
  it("recusa link no nome e limita pedidos em aberto por telefone", async () => {
    expect(await criarPedido(pedido({ nome: "https://golpe.com" }))).toMatchObject({ ok: false });
    expect(await criarPedido(pedido({ nome: "golpe.com agora" }))).toMatchObject({ ok: false });
    const leve = { itens: [{ opcaoId: encomenda, quantidade: 1, personalizacao: "" }], totalEsperado: 3800, nome: "João D'Ávila Jr." };
    for (let i = 0; i < 3; i++) await criar(leve);
    expect(await criarPedido(pedido(leve))).toMatchObject({ ok: false, erro: expect.stringMatching(/3 pedidos/) });
  });
});
