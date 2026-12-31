import type { Metadata } from "next";
import Link from "next/link";
import { after } from "next/server";
import { exigirAdmin } from "@/lib/auth";
import { processarAvisos } from "@/lib/avisos";
import { entregaPronta, obterConfig, pixPronto, whatsappPronto } from "@/lib/config";
import { db } from "@/lib/db";
import { reais } from "@/lib/dinheiro";
import { expirarVencidos, resumoPainel } from "@/lib/pedidos";
import type { Status } from "@/lib/status";

export const metadata: Metadata = { title: "Início" };

const FILA: { status: Status; um: string; varios: string; dica: string }[] = [
  { status: "em_conferencia", um: "Pix para conferir", varios: "Pix para conferir", dica: "O cliente avisou que pagou. Confira no banco." },
  { status: "pago", um: "Pedido pago", varios: "Pedidos pagos", dica: "Pagamento confirmado. Pode começar a produzir." },
  { status: "em_producao", um: "Em produção", varios: "Em produção", dica: "Quando terminar, marque como enviado ou pronto." },
  { status: "aguardando_pagamento", um: "Aguardando pagamento", varios: "Aguardando pagamento", dica: "O cliente ainda não avisou que pagou." },
];

export default async function Inicio() {
  await exigirAdmin();
  await expirarVencidos();
  after(() => processarAvisos());
  const [resumo, config, [ativos]] = await Promise.all([
    resumoPainel(), obterConfig(),
    db()<{ sim: boolean }[]>`select exists(select 1 from produtos p where p.ativo and exists (select 1 from opcoes o where o.produto_id = p.id)) as sim`,
  ]);
  const passos = [
    { feito: pixPronto(config), nome: "Cadastrar o Pix para receber", href: "/admin/configuracoes#pix" },
    { feito: entregaPronta(config), nome: "Definir o frete ou a retirada", href: "/admin/configuracoes#entrega" },
    { feito: !!ativos?.sim, nome: "Publicar pelo menos um produto", href: "/admin/produtos" },
  ];
  const whats = whatsappPronto(config);
  const vendedor = !!(config.vendedorNome && config.vendedorDocumento && config.vendedorEndereco);
  const falta = !vendedor || passos.some((p) => !p.feito);
  const fila = FILA.filter((f) => resumo.porStatus[f.status]);
  const { vendasMes, estoqueBaixo } = resumo;

  return (
    <div className="pilha folgada">
      <h1>Início</h1>

      {falta ? (
        <section className="aviso atencao pilha" aria-labelledby="t-abrir">
          <div className="pilha curta"><h2 id="t-abrir">Para abrir a loja</h2><p>Os clientes só conseguem comprar com o Pix, a entrega e um produto prontos.</p></div>
          <ul className="passos">
            {[...passos, { feito: vendedor, nome: "Preencher os dados do vendedor (a lei pede)", href: "/admin/configuracoes#vendedor" }, { feito: whats, nome: "Conectar o WhatsApp (opcional)", href: "/admin/whatsapp" }].map((p) => (
              <li key={p.href}>
                <span className={`etiqueta ${p.feito ? "ok" : ""}`}>{p.feito ? "Pronto" : "Falta"}</span>
                {p.feito ? <span>{p.nome}</span> : <Link href={p.href}>{p.nome}</Link>}
              </li>
            ))}
          </ul>
        </section>
      ) : !whats && (
        <p className="aviso">Quer receber os pedidos no WhatsApp? <Link href="/admin/whatsapp" className="alvo">Conectar o WhatsApp</Link> (opcional)</p>
      )}

      {resumo.conferenciaParada > 0 && (
        <p className="aviso atencao">{resumo.conferenciaParada === 1 ? "1 pedido espera" : `${resumo.conferenciaParada} pedidos esperam`} a conferência do Pix há mais de 2 dias e {resumo.conferenciaParada === 1 ? "segura" : "seguram"} peças do estoque. <Link href="/admin/pedidos?status=em_conferencia" className="alvo">Conferir</Link></p>
      )}

      <section className="pilha" aria-labelledby="t-fila">
        <h2 id="t-fila">O que precisa de você</h2>
        {fila.length ? (
          <ul className="fila">
            {fila.map((f) => {
              const n = resumo.porStatus[f.status]!;
              return (
                <li key={f.status}>
                  <Link href={`/admin/pedidos?status=${f.status}`}>
                    <strong className="numero">{n}</strong>
                    <span><b>{n === 1 ? f.um : f.varios}</b><span className="suave pequeno bloco">{f.dica}</span></span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : <p className="suave">Nenhum pedido esperando por você agora.</p>}
      </section>

      <div className="grade2 folga">
        <section className="pilha curta" aria-labelledby="t-mes">
          <h2 id="t-mes">Vendas deste mês</h2>
          <p className="numero">{reais(vendasMes.valor)}</p>
          <p className="suave">{vendasMes.pedidos === 0 ? "Nenhum pedido pago ainda neste mês." : vendasMes.pedidos === 1 ? "1 pedido pago" : `${vendasMes.pedidos} pedidos pagos`}</p>
        </section>
        <section className="pilha curta" aria-labelledby="t-estoque">
          <h2 id="t-estoque">Estoque baixo</h2>
          {estoqueBaixo.length ? (
            <ul className="tabela">
              {estoqueBaixo.map((e, i) => (
                <li key={i}>
                  <Link href={`/admin/produtos/${e.produto_id}`} className="alvo">{e.nome}{e.opcao && ` (${e.opcao})`}</Link>
                  <span className={`etiqueta ${e.estoque === 0 ? "mal" : "atencao"}`}>{e.estoque === 0 ? "Esgotado" : e.estoque === 1 ? "Resta 1" : `Restam ${e.estoque}`}</span>
                </li>
              ))}
            </ul>
          ) : <p className="suave">Nenhum produto acabando.</p>}
        </section>
      </div>
    </div>
  );
}
