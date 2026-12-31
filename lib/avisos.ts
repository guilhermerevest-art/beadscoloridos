import "server-only";
import { db, type Tx } from "./db";
import { lerConfig, whatsappPronto, type Config } from "./config";
import { enviarWhats } from "./evolution";
import { reais } from "./dinheiro";
import { formatarTelefone } from "./texto";
import { urlSite } from "./site";

export type TipoAviso = "novo_pedido" | "cliente_pagou" | "pago" | "em_producao" | "enviado" | "cancelado" | "expirado";

/** Grava as mensagens na fila, na mesma transação que mudou o pedido. */
export async function avisar(tx: Tx, c: Config, pedidoId: string, tipo: TipoAviso): Promise<void> {
  const [p] = await tx`select numero, token, cliente_nome, cliente_telefone, entrega, total, rastreio,
    (select string_agg(quantidade || 'x ' || nome || case when opcao_nome <> '' then ' (' || opcao_nome || ')' else '' end, E'\n' order by nome) from itens_pedido where pedido_id = pedidos.id) as itens
    from pedidos where id = ${pedidoId}`;
  if (!p) return;
  const link = `${urlSite()}/pedido/${p.token}`;
  const painel = `${urlSite()}/admin/pedidos/${pedidoId}`;
  const oi = `Oi, ${String(p.cliente_nome).split(" ")[0]}!`;
  const n = `#${p.numero}`;
  const retirada = p.entrega === "retirada";
  let loja = "", cliente = "";
  switch (tipo) {
    case "novo_pedido":
      loja = `*Novo pedido ${n}*\n${p.cliente_nome}, ${formatarTelefone(p.cliente_telefone)}\n\n${p.itens}\n\nTotal: ${reais(p.total)} (${retirada ? "retirada" : "envio"})\n${painel}`;
      cliente = `${oi} Recebemos seu pedido ${n} na ${c.nomeLoja}.\n\n${p.itens}\n\nTotal: ${reais(p.total)}\nPague com o Pix e acompanhe tudo por aqui:\n${link}`;
      break;
    case "cliente_pagou":
      loja = `*Pedido ${n}: cliente avisou que pagou*\n${p.cliente_nome}, ${reais(p.total)}\nConfira o Pix no banco antes de confirmar:\n${painel}`;
      break;
    case "pago": cliente = `${oi} O pagamento do pedido ${n} foi confirmado. Obrigado pela compra!\nAcompanhe: ${link}`; break;
    case "em_producao": cliente = `${oi} Seu pedido ${n} entrou em produção.\nAcompanhe: ${link}`; break;
    case "enviado":
      cliente = retirada ? `${oi} Seu pedido ${n} está pronto para retirada.\n${c.retiradaTexto}\n${link}`
        : `${oi} Seu pedido ${n} foi enviado.${p.rastreio ? `\nCódigo de rastreio: ${p.rastreio}` : ""}\nAcompanhe: ${link}`;
      break;
    case "cancelado": cliente = `${oi} O pedido ${n} foi cancelado. Se tiver dúvidas, é só responder.\n${link}`; break;
    case "expirado": cliente = `${oi} O prazo para pagar o pedido ${n} terminou e ele foi cancelado. Se já pagou, fale com a gente.\n${link}`; break;
  }
  // Um pedido só vira mensagem se a integração estiver ligada; senão a fila juntaria avisos velhos.
  if (!whatsappPronto(c)) return;
  const daLoja = c.avisosPara || c.whatsapp;
  if (loja && c.avisarLoja && daLoja) await tx`insert into avisos (pedido_id, destino, telefone, texto) values (${pedidoId}, 'loja', ${daLoja}, ${loja})`;
  if (cliente && c.avisarCliente) await tx`insert into avisos (pedido_id, destino, telefone, texto) values (${pedidoId}, 'cliente', ${p.cliente_telefone}, ${cliente})`;
}

/** Envia o que está na fila. Tenta até 5 vezes, com intervalos crescentes. */
/** Vários lotes pequenos, parando antes do limite de tempo da função na Vercel. */
export async function processarAvisos(): Promise<void> {
  const fim = Date.now() + 10_000;
  while (Date.now() < fim && (await enviarLote()) === 3);
}

async function enviarLote(): Promise<number> {
  const c = await lerConfig();
  if (!whatsappPronto(c)) return 0;
  // Reserva o lote por 5 minutos: dois processos nunca enviam a mesma mensagem.
  const lote = await db()`update avisos set tentativas = tentativas + 1, proxima_em = now() + interval '5 minutes'
    where id in (select id from avisos where situacao = 'pendente' and proxima_em <= now() order by id limit 3 for update skip locked)
    returning id, telefone, texto, tentativas`;
  for (const a of [...lote].sort((x, y) => Number(x.id) - Number(y.id))) {
    const erro = await enviarWhats(c, a.telefone, a.texto);
    if (!erro) await db()`update avisos set situacao = 'enviado', erro = '', enviado_em = now() where id = ${a.id}`;
    else await db()`update avisos set erro = ${erro}, situacao = ${a.tentativas >= 5 ? "falhou" : "pendente"},
      proxima_em = now() + ${5 * 3 ** (a.tentativas - 1)} * interval '1 minute' where id = ${a.id}`;
  }
  return lote.length;
}

export type Aviso = { id: string; destino: "loja" | "cliente"; situacao: "pendente" | "enviado" | "falhou"; erro: string; criado_em: Date };
export async function avisosDoPedido(pedidoId: string): Promise<Aviso[]> {
  return db()<Aviso[]>`select id, destino, situacao, erro, criado_em from avisos where pedido_id = ${pedidoId} order by id`;
}
