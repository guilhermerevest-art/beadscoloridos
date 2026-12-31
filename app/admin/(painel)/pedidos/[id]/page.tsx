import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirAdmin } from "@/lib/auth";
import { avisosDoPedido, type Aviso } from "@/lib/avisos";
import { urlImagem } from "@/lib/catalogo";
import { obterConfig, whatsappPronto } from "@/lib/config";
import { reais } from "@/lib/dinheiro";
import { expirarVencidos, pedidoPorId } from "@/lib/pedidos";
import { rotuloStatus } from "@/lib/status";
import { urlSite } from "@/lib/site";
import { dataHora, formatarTelefone, linkWhats } from "@/lib/texto";
import { AcoesPedido, NotaInterna, Rastreio } from "@/components/admin/Pedido";
import { Copiar } from "@/components/admin/Copiar";
import { EtiquetaStatus } from "@/components/admin/EtiquetaStatus";

export const metadata: Metadata = { title: "Pedido" };

const AUTOR = { cliente: "Cliente", loja: "Loja", sistema: "Automático" } as const;
const SITUACAO: Record<Aviso["situacao"], [string, string]> = { pendente: ["Na fila", "atencao"], enviado: ["Enviado", "ok"], falhou: ["Não enviado", "mal"] };

export default async function Detalhe({ params }: PageProps<"/admin/pedidos/[id]">) {
  await exigirAdmin();
  const { id } = await params;
  await expirarVencidos();
  const p = await pedidoPorId(id);
  if (!p) notFound();
  const [avisos, config] = await Promise.all([avisosDoPedido(p.id), obterConfig()]);
  const e = p.endereco;
  const cep = e?.cep.replace(/^(\d{5})(\d{3})$/, "$1-$2");
  const linhas = e ? [p.cliente_nome, `${e.rua}, ${e.numero}${e.complemento ? `, ${e.complemento}` : ""}`, e.bairro, `${e.cidade} - ${e.uf}`, `CEP ${cep}`] : [];
  const nome = p.cliente_nome.split(" ")[0];
  const linkCliente = `${urlSite()}/pedido/${p.token}`;
  const saiu = p.status === "enviado" || p.status === "entregue";

  return (
    <div className="pilha folgada">
      <div className="pilha curta">
        <Link href="/admin/pedidos" className="alvo">Voltar para pedidos</Link>
        <div className="linha"><h1>Pedido #{p.numero}</h1><EtiquetaStatus status={p.status} entrega={p.entrega} /></div>
        <p className="suave">Feito em {dataHora(p.criado_em)}{p.status === "aguardando_pagamento" && `. O prazo para pagar vai até ${dataHora(p.expira_em)}.`}</p>
      </div>

      <div className="detalhe">
        <div className="pilha folgada">
          <AcoesPedido id={p.id} status={p.status} entrega={p.entrega} rastreio={p.rastreio} total={reais(p.total)} numero={p.numero} />

          <section className="pilha" aria-labelledby="t-itens">
            <h2 id="t-itens">Peças</h2>
            <ul className="itens">
              {p.itens.map((i) => (
                <li key={i.id}>
                  {i.imagem_id ? <img src={urlImagem(i.imagem_id)} alt="" width={72} height={72} loading="lazy" /> : <span className="semfoto">Sem foto</span>}
                  <div>
                    <b>{i.quantidade}x {i.produto_id ? <Link href={`/admin/produtos/${i.produto_id}`}>{i.nome}</Link> : i.nome}</b>
                    {i.opcao_nome && <span className="bloco">{i.opcao_nome}</span>}
                    {i.personalizacao && <p className="recado"><b>Personalização:</b> {i.personalizacao}</p>}
                  </div>
                  <span className="valor">{reais(i.preco * i.quantidade)}</span>
                </li>
              ))}
            </ul>
            {p.observacao && <p className="recado"><b>Recado do cliente:</b> {p.observacao}</p>}
            <dl className="totais">
              <div><dt>Peças</dt><dd>{reais(p.subtotal)}</dd></div>
              <div><dt>{p.entrega === "retirada" ? "Retirada" : "Frete"}</dt><dd>{p.frete ? reais(p.frete) : "Grátis"}</dd></div>
              <div className="soma"><dt>Total</dt><dd>{reais(p.total)}</dd></div>
            </dl>
          </section>
        </div>

        <div className="pilha folgada">
          <section className="pilha" aria-labelledby="t-cliente">
            <h2 id="t-cliente">Cliente</h2>
            <div><b className="bloco">{p.cliente_nome}</b><span className="bloco">{formatarTelefone(p.cliente_telefone)}</span><a href={`mailto:${p.cliente_email}`} className="alvo quebra">{p.cliente_email}</a></div>
            <div className="linha">
              <a className="btn menor" target="_blank" rel="noopener noreferrer" href={linkWhats(p.cliente_telefone, `Oi, ${nome}! Aqui é da ${config.nomeLoja}, sobre o seu pedido #${p.numero}.`)}>Chamar no WhatsApp</a>
              <Copiar texto={linkCliente}>Copiar link do pedido</Copiar>
            </div>
          </section>

          <section className="pilha" aria-labelledby="t-entrega">
            <h2 id="t-entrega">{p.entrega === "retirada" ? "Retirada" : "Entrega"}</h2>
            {e ? <><address>{linhas.map((l, i) => <span key={i} className="bloco">{l}</span>)}</address><Copiar texto={linhas.join("\n")}>Copiar endereço</Copiar></>
              : <p>O cliente vai retirar o pedido.</p>}
            {p.entrega === "envio" && saiu && <Rastreio id={p.id} rastreio={p.rastreio} />}
            {p.entrega === "envio" && saiu && p.rastreio && (
              <a className="alvo" target="_blank" rel="noopener noreferrer" href={linkWhats(p.cliente_telefone, `Oi, ${nome}! O código de rastreio do seu pedido #${p.numero} é ${p.rastreio}. Acompanhe: ${linkCliente}`)}>Mandar o rastreio pelo WhatsApp</a>
            )}
          </section>

          <NotaInterna id={p.id} nota={p.nota_interna} />

          <section className="pilha" aria-labelledby="t-hist">
            <h2 id="t-hist">Histórico</h2>
            <ol className="historia">
              {p.eventos.map((ev) => (
                <li key={ev.id}><b>{rotuloStatus(ev.status, p.entrega)}</b><span className="suave pequeno bloco">{dataHora(ev.criado_em)}, {AUTOR[ev.autor]}</span>{ev.mensagem && <p>{ev.mensagem}</p>}</li>
              ))}
            </ol>
          </section>

          <section className="pilha" aria-labelledby="t-avisos">
            <h2 id="t-avisos">Avisos no WhatsApp</h2>
            {avisos.length ? (
              <ul className="tabela">
                {avisos.map((a) => (
                  <li key={a.id}>
                    <span>{a.destino === "loja" ? "Para a loja" : "Para o cliente"}<span className="suave pequeno bloco">{dataHora(a.criado_em)}{a.situacao !== "enviado" && a.erro && `. ${a.erro}`}</span></span>
                    <span className={`etiqueta ${SITUACAO[a.situacao][1]}`}>{SITUACAO[a.situacao][0]}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="suave">{whatsappPronto(config) ? "Nenhum aviso automático para este pedido." : <>O WhatsApp ainda não está conectado, então nenhum aviso automático foi enviado. <Link href="/admin/whatsapp">Conectar</Link></>}</p>}
          </section>
        </div>
      </div>
    </div>
  );
}
