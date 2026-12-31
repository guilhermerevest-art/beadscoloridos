import type { Metadata } from "next";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { AtualizarSozinho, JaPaguei, Copiar } from "@/components/loja/Pagamento";
import { urlImagem } from "@/lib/catalogo";
import { obterConfig } from "@/lib/config";
import { reais } from "@/lib/dinheiro";
import { pedidoPorToken } from "@/lib/pedidos";
import { rotuloStatus, type Status } from "@/lib/status";
import { dataHora, linkWhats } from "@/lib/texto";

export const metadata: Metadata = { title: "Seu pedido", robots: { index: false, follow: false }, referrer: "no-referrer" };
const CAMINHO: Status[] = ["aguardando_pagamento", "em_conferencia", "pago", "em_producao", "enviado", "entregue"];

export default async function PaginaPedido({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[\w-]{20,40}$/.test(token)) notFound();
  const [p, c] = await Promise.all([pedidoPorToken(token), obterConfig()]);
  if (!p) notFound();
  const onde = CAMINHO.indexOf(p.status);
  const quando = (s: Status) => p.eventos.findLast((e) => e.status === s)?.criado_em;
  const whats = c.whatsapp && linkWhats(c.whatsapp, `Oi! É sobre o pedido #${p.numero}.`);
  const ultima = p.eventos.at(-1);
  const pagar = p.status === "aguardando_pagamento";
  return (
    <div className="caixa secao pilha" style={{ gap: 30 }}>
      {["aguardando_pagamento", "em_conferencia"].includes(p.status) && <AtualizarSozinho />}
      <div className="pilha" style={{ gap: 8 }}>
        <h1>Pedido #{p.numero}</h1>
        <p>{pagar ? "Falta só o pagamento. Guarde esta página: é por ela que você acompanha o pedido." : p.status === "em_conferencia" ? "Obrigado! Estamos conferindo o seu Pix e avisamos assim que estiver confirmado." : `Situação: ${rotuloStatus(p.status, p.entrega).toLowerCase()}.`}</p>
      </div>
      {pagar && (
        <section className="pix" aria-labelledby="t-pix">
          <img src={await QRCode.toDataURL(p.pix_codigo, { margin: 0, width: 440, errorCorrectionLevel: "M" })} alt="QR Code do Pix deste pedido" width="240" height="240" />
          <div className="pilha">
            <h2 id="t-pix">Pague {reais(p.total)} com Pix</h2>
            <p>Leia o QR Code no aplicativo do seu banco ou use o código copia e cola. O valor já vem preenchido.</p>
            <Copiar codigo={p.pix_codigo} />
            <p className="pequeno">Quem recebe: <strong>{c.pixNome}</strong>. Pague até {dataHora(p.expira_em)}; depois disso o pedido é cancelado.</p>
            <JaPaguei token={p.token} />
          </div>
        </section>
      )}
      {p.status === "cancelado" && <div className="aviso mal">Este pedido foi cancelado. {ultima?.mensagem} Se você já pagou, fale com a gente.</div>}
      <div className="compra" style={{ marginTop: 0 }}>
        <section className="pilha" aria-labelledby="t-and" style={{ gap: 20 }}>
          <h2 id="t-and">Andamento</h2>
          {p.status !== "cancelado" && (
            <ol className="etapas">
              {CAMINHO.map((s, i) => {
                const q = i <= onde ? quando(s) : undefined;
                return <li key={s} className={`${i <= onde ? "feita" : ""} ${i === onde ? "agora" : ""}`} aria-current={i === onde ? "step" : undefined}><div><strong>{rotuloStatus(s, p.entrega)}</strong>{q && <p className="pequeno suave">{dataHora(q)}</p>}</div></li>;
              })}
            </ol>
          )}
          {p.status !== "cancelado" && ultima?.mensagem && ultima.autor === "loja" && <p className="aviso"><strong>Recado da loja:</strong> {ultima.mensagem}</p>}
          {p.rastreio && <div className="aviso ok"><strong>Código de rastreio: {p.rastreio}</strong><p><a href="https://rastreamento.correios.com.br/app/index.php" target="_blank" rel="noopener noreferrer">Consultar nos Correios</a></p></div>}
          {whats && <p>Alguma dúvida? <a href={whats} target="_blank" rel="noopener noreferrer">Fale com a gente pelo WhatsApp</a>.</p>}
        </section>
        <aside className="resumo" aria-label="Resumo do pedido">
          <ul className="pilha">
            {p.itens.map((i) => (
              <li key={i.id} style={{ display: "grid", gridTemplateColumns: "56px minmax(0,1fr) auto", gap: 12 }}>
                <span className="foto" style={{ borderRadius: 12 }}>{i.imagem_id && <img src={urlImagem(i.imagem_id)} alt="" width="56" height="56" />}</span>
                <span>{i.quantidade}x {i.nome}{i.opcao_nome && `, ${i.opcao_nome}`}{i.personalizacao && <span className="pequeno suave" style={{ display: "block" }}>Personalização: {i.personalizacao}</span>}</span>
                <span>{reais(i.preco * i.quantidade)}</span>
              </li>
            ))}
          </ul>
          <dl className="valores">
            <div><dt>Peças</dt><dd>{reais(p.subtotal)}</dd></div>
            <div><dt>Frete</dt><dd>{p.entrega === "retirada" ? "Retirada" : p.frete ? reais(p.frete) : "Grátis"}</dd></div>
            <div className="total"><dt>Total</dt><dd>{reais(p.total)}</dd></div>
          </dl>
          {p.endereco ? <p className="pequeno">Entrega: {p.endereco.rua}, {p.endereco.numero}{p.endereco.complemento && `, ${p.endereco.complemento}`}, {p.endereco.bairro}, {p.endereco.cidade}/{p.endereco.uf}, CEP {p.endereco.cep.replace(/(\d{5})(\d{3})/, "$1-$2")}</p>
            : <p className="pequeno descricao">Retirada: {c.retiradaTexto || "combinamos o local e o horário pelo WhatsApp."}</p>}
        </aside>
      </div>
    </div>
  );
}
