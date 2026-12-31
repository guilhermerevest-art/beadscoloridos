import "server-only";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { db, type Tx } from "./db";
import { lerConfig, lojaAberta } from "./config";
import { calcularFrete, UFS } from "./frete";
import { gerarPix, normalizarChave } from "./pix";
import { avisar, type TipoAviso } from "./avisos";
import { PROXIMOS, type Entrega, type Status } from "./status";

export const MAX_POR_ITEM = 50;

const linha = z.object({
  opcaoId: z.uuid(),
  quantidade: z.number().int().min(1).max(MAX_POR_ITEM),
  personalizacao: z.string().trim().max(300).default(""),
});
export type LinhaCarrinho = z.infer<typeof linha>;
export const esquemaCarrinho = z.array(linha).max(40);

export type Endereco = { cep: string; rua: string; numero: string; complemento: string; bairro: string; cidade: string; uf: string };
const obrigatorio = (m: string, max = 120) => z.string().trim().min(1, m).max(max);

export const esquemaPedido = z.object({
  chaveEnvio: z.uuid(),
  itens: esquemaCarrinho.min(1, "Seu carrinho está vazio."),
  totalEsperado: z.number().int(),
  // Só letras: o nome vai em mensagens de WhatsApp enviadas pelo número da loja.
  nome: z.string().trim().min(3, "Digite seu nome completo.").max(80).regex(/^[\p{L}\p{M}' ’.-]+$/u, "Use só letras no nome.").refine((n) => !/\.\S/.test(n), "Use só letras no nome."),
  email: z.string().trim().toLowerCase().pipe(z.email("Digite um e-mail válido.").max(160)),
  telefone: z.string().transform((t) => t.replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "")).pipe(z.string().regex(/^\d{10,11}$/, "Digite o telefone com DDD.")),
  observacao: z.string().trim().max(500).default(""),
  entrega: z.enum(["envio", "retirada"]),
  endereco: z.object({
    cep: z.string().transform((c) => c.replace(/\D/g, "")).pipe(z.string().length(8, "O CEP tem 8 números.")),
    rua: obrigatorio("Digite a rua."),
    numero: obrigatorio("Digite o número, ou S/N.", 20),
    complemento: z.string().trim().max(80).default(""),
    bairro: obrigatorio("Digite o bairro."),
    cidade: obrigatorio("Digite a cidade."),
    uf: z.enum(UFS, "Escolha o estado."),
  }).nullable(),
}).superRefine((d, c) => {
  if (d.entrega === "envio" && !d.endereco) c.addIssue({ code: "custom", path: ["endereco", "cep"], message: "Digite o endereço de entrega." });
});

export type Cotado = {
  opcaoId: string; produtoId: string; slug: string; nome: string; opcaoNome: string; preco: number; estoque: number | null;
  personalizavel: boolean; imagemId: string | null; disponivel: boolean;
};

/** Preço e estoque atuais dos itens; o navegador nunca decide o preço. */
export async function cotar(ids: string[], tx: Tx | ReturnType<typeof db> = db()): Promise<Map<string, Cotado>> {
  if (!ids.length) return new Map();
  const linhas = await tx<Cotado[]>`
    select o.id as "opcaoId", p.id as "produtoId", p.slug, p.nome, o.nome as "opcaoNome", o.preco, o.estoque, p.personalizavel,
      (select i.id from imagens i where i.produto_id = p.id order by i.posicao, i.criado_em limit 1) as "imagemId",
      (p.ativo and (o.estoque is null or o.estoque > 0)) as disponivel
    from opcoes o join produtos p on p.id = o.produto_id where o.id in ${tx(ids)}`;
  return new Map(linhas.map((l) => [l.opcaoId, l]));
}

export type Pedido = {
  id: string; numero: string; token: string; status: Status; cliente_nome: string; cliente_email: string; cliente_telefone: string;
  entrega: Entrega; endereco: Endereco | null; observacao: string; subtotal: number; frete: number; total: number; pix_codigo: string;
  rastreio: string; nota_interna: string; expira_em: Date; criado_em: Date; atualizado_em: Date;
};
export type ItemPedido = { id: string; produto_id: string | null; opcao_id: string | null; imagem_id: string | null; nome: string; opcao_nome: string; personalizacao: string; preco: number; quantidade: number; baixou_estoque: boolean };
export type Evento = { id: string; status: Status; mensagem: string; autor: "cliente" | "loja" | "sistema"; criado_em: Date };
export type PedidoCompleto = Pedido & { itens: ItemPedido[]; eventos: Evento[] };

class Recusa extends Error {}
export type ResultadoPedido = { ok: true; token: string } | { ok: false; erro: string; campos?: Record<string, string> };

export async function criarPedido(entrada: unknown): Promise<ResultadoPedido> {
  const lido = esquemaPedido.safeParse(entrada);
  if (!lido.success) {
    const campos: Record<string, string> = {};
    for (const i of lido.error.issues) campos[i.path.map(String).at(-1) ?? "geral"] ??= i.message;
    return { ok: false, erro: campos.itens ?? "Confira os campos destacados.", campos };
  }
  const d = lido.data;
  const config = await lerConfig();
  if (!lojaAberta(config)) return { ok: false, erro: "A loja ainda não está recebendo pedidos. Volte em breve." };
  if (d.entrega === "retirada" && !config.retiradaAtiva) return { ok: false, erro: "A retirada não está disponível. Escolha o envio." };
  await expirarVencidos();

  try {
    const token = await db().begin(async (tx) => {
      // Dois envios do mesmo formulário viram um pedido só.
      await tx`select pg_advisory_xact_lock(hashtextextended(${d.chaveEnvio}, 0))`;
      const [igual] = await tx`select token from pedidos where chave_envio = ${d.chaveEnvio}`;
      if (igual) return igual.token as string;

      const quantidades = new Map<string, number>();
      for (const i of d.itens) quantidades.set(i.opcaoId, (quantidades.get(i.opcaoId) ?? 0) + i.quantidade);
      const ids = [...quantidades.keys()].sort(); // ordem fixa evita travamento entre compras simultâneas
      await tx`select id from opcoes where id in ${tx(ids)} order by id for update`;
      const cotados = await cotar(ids, tx);
      const baixou = new Set<string>();
      for (const id of ids) {
        const c = cotados.get(id);
        const q = quantidades.get(id)!;
        if (!c || !c.disponivel) throw new Recusa(`${c?.nome ?? "Um dos produtos"} não está mais disponível. Remova do carrinho para continuar.`);
        if (c.estoque != null) {
          if (c.estoque < q) throw new Recusa(`Só ${c.estoque === 1 ? "resta 1 unidade" : `restam ${c.estoque} unidades`} de ${c.nome}. Ajuste a quantidade no carrinho.`);
          await tx`update opcoes set estoque = estoque - ${q} where id = ${id}`;
          baixou.add(id);
        }
      }
      const subtotal = d.itens.reduce((s, i) => s + cotados.get(i.opcaoId)!.preco * i.quantidade, 0);
      const frete = d.entrega === "retirada" ? 0 : calcularFrete(config, d.endereco!.cep, subtotal);
      if (frete == null) throw new Recusa("Ainda não entregamos nesse CEP. Confira o número ou fale com a gente.");
      const total = subtotal + frete;
      if (total !== d.totalEsperado) throw new Recusa("Os preços foram atualizados enquanto você comprava. Confira o novo total e confirme de novo.");
      if (total > 100_000_00) throw new Recusa("Para pedidos desse valor, fale direto com a loja.");

      // Poucos pedidos em aberto por telefone: ninguém prende o estoque nem usa a loja para encher alguém de mensagens.
      await tx`select pg_advisory_xact_lock(hashtextextended(${"fone" + d.telefone}, 0))`;
      const [abertos] = await tx`select count(*)::int as n from pedidos where cliente_telefone = ${d.telefone} and status in ('aguardando_pagamento', 'em_conferencia')`;
      if (abertos!.n >= 3) throw new Recusa("Você já tem 3 pedidos esperando pagamento. Pague um deles ou fale com a loja.");

      const novo = randomBytes(18).toString("base64url");
      const [p] = await tx`
        insert into pedidos (token, chave_envio, cliente_nome, cliente_email, cliente_telefone, entrega, endereco, observacao, subtotal, frete, total, pix_codigo, expira_em)
        values (${novo}, ${d.chaveEnvio}, ${d.nome}, ${d.email}, ${d.telefone}, ${d.entrega}, ${d.entrega === "envio" ? tx.json(d.endereco) : null},
          ${d.observacao}, ${subtotal}, ${frete}, ${total}, '', now() + ${config.horasParaPagar} * interval '1 hour')
        returning id, numero`;
      const pix = gerarPix({ chave: normalizarChave(config.pixTipo!, config.pixChave)!, nome: config.pixNome, cidade: config.pixCidade, centavos: total, txid: `PEDIDO${p!.numero}` });
      await tx`update pedidos set pix_codigo = ${pix} where id = ${p!.id}`;
      for (const i of d.itens) {
        const c = cotados.get(i.opcaoId)!;
        await tx`insert into itens_pedido (pedido_id, produto_id, opcao_id, imagem_id, nome, opcao_nome, personalizacao, preco, quantidade, baixou_estoque)
          values (${p!.id}, ${c.produtoId}, ${c.opcaoId}, ${c.imagemId}, ${c.nome}, ${c.opcaoNome}, ${c.personalizavel ? i.personalizacao : ""}, ${c.preco}, ${i.quantidade}, ${baixou.has(i.opcaoId)})`;
      }
      await tx`insert into eventos_pedido (pedido_id, status, autor) values (${p!.id}, 'aguardando_pagamento', 'cliente')`;
      await avisar(tx, config, p!.id, "novo_pedido");
      return novo;
    });
    return { ok: true, token };
  } catch (e) {
    if (e instanceof Recusa) return { ok: false, erro: e.message };
    throw e;
  }
}

const AVISO_DO_STATUS: Partial<Record<Status, TipoAviso>> = { pago: "pago", enviado: "enviado", cancelado: "cancelado", em_producao: "em_producao" };

async function devolverEstoque(tx: Tx, pedidoId: string) {
  // Mesma ordem de bloqueio da compra, para as duas nunca travarem uma à outra.
  await tx`select id from opcoes where id in (select opcao_id from itens_pedido where pedido_id = ${pedidoId}) order by id for update`;
  await tx`update opcoes o set estoque = o.estoque + s.q
    from (select opcao_id, sum(quantidade)::int as q from itens_pedido where pedido_id = ${pedidoId} and baixou_estoque group by opcao_id) s
    where o.id = s.opcao_id and o.estoque is not null`;
  await tx`update itens_pedido set baixou_estoque = false where pedido_id = ${pedidoId}`;
}

async function retomarEstoque(tx: Tx, pedidoId: string) {
  const itens = await tx`select opcao_id, min(nome) as nome, sum(quantidade)::int as q from itens_pedido where pedido_id = ${pedidoId} and opcao_id is not null group by opcao_id order by opcao_id`;
  for (const i of itens) {
    const [o] = await tx`select estoque from opcoes where id = ${i.opcao_id} for update`;
    if (!o || o.estoque == null) continue;
    if (o.estoque < i.q) throw new Recusa(`Não há estoque suficiente de ${i.nome} para reativar o pedido. Ajuste o estoque do produto primeiro.`);
    await tx`update opcoes set estoque = estoque - ${i.q} where id = ${i.opcao_id}`;
    await tx`update itens_pedido set baixou_estoque = true where pedido_id = ${pedidoId} and opcao_id = ${i.opcao_id}`;
  }
}

/** Cancela pedidos não pagos fora do prazo e devolve as peças ao estoque. */
export async function expirarVencidos(): Promise<void> {
  const vencidos = await db()`select id from pedidos where status = 'aguardando_pagamento' and expira_em < now() order by id limit 50`;
  if (!vencidos.length) return;
  const config = await lerConfig();
  for (const { id } of vencidos) {
    await db().begin(async (tx) => {
      const [p] = await tx`update pedidos set status = 'cancelado', atualizado_em = now()
        where id = ${id} and status = 'aguardando_pagamento' and expira_em < now() returning id`;
      if (!p) return;
      await devolverEstoque(tx, id);
      await tx`insert into eventos_pedido (pedido_id, status, mensagem, autor) values (${id}, 'cancelado', 'O prazo para pagar terminou.', 'sistema')`;
      await avisar(tx, config, id, "expirado");
    });
  }
}

/** Cliente avisa que pagou. Não confirma nada: a loja confere no banco. */
export async function informarPagamento(token: string): Promise<string | null> {
  const config = await lerConfig();
  return db().begin(async (tx) => {
    const [p] = await tx`update pedidos set status = 'em_conferencia', atualizado_em = now()
      where token = ${token} and status = 'aguardando_pagamento' and expira_em > now() returning id`;
    if (!p) return "Este pedido não está mais aguardando pagamento.";
    await tx`insert into eventos_pedido (pedido_id, status, autor) values (${p.id}, 'em_conferencia', 'cliente')`;
    await avisar(tx, config, p.id, "cliente_pagou");
    return null;
  });
}

/** Muda a situação pelo painel. Devolve a mensagem de erro, ou nulo se deu certo. */
export async function mudarStatus(id: string, de: Status, para: Status, extra: { mensagem?: string; rastreio?: string } = {}): Promise<string | null> {
  const config = await lerConfig();
  try {
    return await db().begin(async (tx) => {
      const [p] = await tx`select status, expira_em from pedidos where id = ${id} for update`;
      if (!p) return "Pedido não encontrado.";
      if (p.status !== de) return "Este pedido mudou em outra tela. Atualize a página e confira.";
      if (!PROXIMOS[de].includes(para)) return "Essa mudança não é permitida.";
      if (para === "cancelado" && de !== "cancelado") await devolverEstoque(tx, id);
      if (de === "cancelado") await retomarEstoque(tx, id);
      const rastreio = extra.rastreio?.trim().slice(0, 60);
      await tx`update pedidos set status = ${para}, atualizado_em = now()
        ${rastreio !== undefined ? tx`, rastreio = ${rastreio}` : tx``}
        ${para === "aguardando_pagamento" ? tx`, expira_em = greatest(expira_em, now() + interval '24 hours')` : tx``}
        where id = ${id}`;
      await tx`insert into eventos_pedido (pedido_id, status, mensagem, autor) values (${id}, ${para}, ${extra.mensagem?.trim().slice(0, 500) ?? ""}, 'loja')`;
      // Desfazer uma etapa não manda a mesma mensagem de novo ao cliente.
      const tipo = de === "enviado" || de === "entregue" ? undefined : AVISO_DO_STATUS[para];
      if (tipo) await avisar(tx, config, id, tipo);
      return null;
    });
  } catch (e) {
    if (e instanceof Recusa) return e.message;
    throw e;
  }
}

async function completar(p: Pedido | undefined): Promise<PedidoCompleto | null> {
  if (!p) return null;
  const [itens, eventos] = await Promise.all([
    db()<ItemPedido[]>`select * from itens_pedido where pedido_id = ${p.id} order by nome, id`,
    db()<Evento[]>`select id, status, mensagem, autor, criado_em from eventos_pedido where pedido_id = ${p.id} order by id`,
  ]);
  return { ...p, itens: [...itens], eventos: [...eventos] };
}

export async function pedidoPorToken(token: string): Promise<PedidoCompleto | null> {
  await expirarVencidos();
  const [p] = await db()<Pedido[]>`select * from pedidos where token = ${token}`;
  return completar(p);
}
export async function pedidoPorId(id: string): Promise<PedidoCompleto | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [p] = await db()<Pedido[]>`select * from pedidos where id = ${id}`;
  return completar(p);
}
export async function localizarPedido(numero: string, email: string): Promise<string | null> {
  if (!/^\d{1,12}$/.test(numero)) return null;
  const [p] = await db()`select token from pedidos where numero = ${numero} and cliente_email = ${email.trim().toLowerCase()}`;
  return p?.token ?? null;
}

export type ResumoPedido = Pick<Pedido, "id" | "numero" | "status" | "cliente_nome" | "entrega" | "total" | "criado_em"> & { pecas: number };
export async function listarPedidos(f: { status?: Status; busca?: string; pagina?: number } = {}): Promise<{ pedidos: ResumoPedido[]; total: number; porPagina: number }> {
  const sql = db();
  const porPagina = 30;
  const b = f.busca?.trim().slice(0, 80);
  const like = b ? `%${b.replace(/[\\%_]/g, "\\$&")}%` : "";
  const onde = sql`where true ${f.status ? sql`and status = ${f.status}` : sql``}
    ${b ? sql`and (cliente_nome ilike ${like} or cliente_email ilike ${like} or cliente_telefone like ${like} or numero::text = ${b.replace(/^#/, "")})` : sql``}`;
  const pedidos = await sql<ResumoPedido[]>`select id, numero, status, cliente_nome, entrega, total, criado_em,
    (select coalesce(sum(quantidade), 0)::int from itens_pedido i where i.pedido_id = pedidos.id) as pecas
    from pedidos ${onde} order by criado_em desc limit ${porPagina} offset ${(Math.max(1, f.pagina ?? 1) - 1) * porPagina}`;
  const [t] = await sql`select count(*)::int as n from pedidos ${onde}`;
  return { pedidos: [...pedidos], total: t!.n, porPagina };
}

export async function resumoPainel() {
  const sql = db();
  const contagem = await sql<{ status: Status; n: number }[]>`select status, count(*)::int as n from pedidos group by status`;
  const [v] = await sql`select coalesce(sum(total), 0)::int as valor, count(*)::int as n from pedidos
    where status in ('pago','em_producao','enviado','entregue')
      and criado_em >= date_trunc('month', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo'`;
  const baixo = await sql<{ produto_id: string; nome: string; opcao: string; estoque: number }[]>`
    select p.id as produto_id, p.nome, o.nome as opcao, o.estoque from opcoes o join produtos p on p.id = o.produto_id
    where p.ativo and o.estoque <= 2 order by o.estoque, p.nome limit 10`;
  const n = Object.fromEntries(contagem.map((c) => [c.status, c.n])) as Partial<Record<Status, number>>;
  const [parados] = await sql`select count(*)::int as n from pedidos where status = 'em_conferencia' and atualizado_em < now() - interval '2 days'`;
  return { conferenciaParada: parados!.n as number, porStatus: n, vendasMes: { valor: v!.valor as number, pedidos: v!.n as number }, estoqueBaixo: [...baixo] };
}
