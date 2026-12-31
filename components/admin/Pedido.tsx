"use client";
import type { ReactNode } from "react";
import { acaoMudarStatus, acaoNota, acaoRastreio } from "@/app/admin/(painel)/pedidos/actions";
import { PROXIMOS, type Entrega, type Status } from "@/lib/status";
import { Confirmar } from "./Confirmar";
import { Area, Campo, Enviar, Retorno, useFormulario } from "./form";

function rotulo(de: Status, para: Status, entrega: Entrega): string {
  switch (para) {
    case "pago": return de === "cancelado" ? "Reativar como pago" : "Confirmar pagamento";
    case "aguardando_pagamento": return "Pix não encontrado";
    case "em_producao": return de === "enviado" ? "Voltar para produção" : "Começar produção";
    case "enviado":
      if (de === "entregue") return entrega === "retirada" ? "Desfazer retirada" : "Desfazer entrega";
      return entrega === "retirada" ? "Pronto para retirada" : "Marcar como enviado";
    case "entregue": return entrega === "retirada" ? "Marcar como retirado" : "Marcar como entregue";
    case "cancelado": return "Cancelar pedido";
    default: return para;
  }
}

type Dados = { id: string; status: Status; entrega: Entrega; rastreio: string; total: string; numero: string };

export function AcoesPedido({ id, status: de, entrega, rastreio, total, numero }: Dados) {
  const { estado, pendente, form, erro } = useFormulario(acaoMudarStatus);
  const pagoAntes = de !== "aguardando_pagamento" && de !== "em_conferencia";
  const envio = (para: Status, conteudo: ReactNode, classe = "btn", texto = rotulo(de, para, entrega)) => (
    <form key={para} {...form} className="pilha">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="de" value={de} />
      <input type="hidden" name="para" value={para} />
      {conteudo}
      <div><Enviar pendente={pendente} className={classe} enviando="Atualizando...">{texto}</Enviar></div>
    </form>
  );
  const explica: Partial<Record<Status, string>> = {
    aguardando_pagamento: "O cliente ainda não avisou que pagou. Se o Pix já caiu no banco, pode confirmar.",
    em_conferencia: "O cliente avisou que pagou. Isso não quer dizer que o dinheiro caiu.",
    pago: "Pagamento confirmado. Hora de fazer as peças.",
    em_producao: entrega === "retirada" ? "Quando as peças ficarem prontas, avise que já dá para retirar." : "Quando postar o pacote, marque como enviado.",
    enviado: entrega === "retirada" ? "Esperando o cliente retirar." : "O pacote está a caminho.",
    entregue: "Tudo certo com este pedido.",
    cancelado: "Pedido cancelado. Se o Pix chegou depois do prazo, você pode reativar, se ainda houver estoque.",
  };
  const conferir = (
    <p className="aviso atencao"><b>Antes de confirmar, abra o aplicativo do banco</b> e veja se entrou um Pix de <b>{total}</b> do pedido #{numero}. Não confie só no comprovante.</p>
  );

  return (
    <section className="acoes pilha" aria-labelledby="t-acoes">
      <h2 id="t-acoes">Próximo passo</h2>
      <p>{explica[de]}</p>
      <Retorno estado={estado} />
      {/* key: ao mudar de situação, os painéis de confirmação voltam fechados */}
      <div className="pilha" key={de}>
        {PROXIMOS[de].map((para) => {
          if (para === "pago" && de !== "cancelado") return envio(para, conferir);
          if (para === "pago") return <Confirmar key={para} botao={rotulo(de, para, entrega)} className="btn claro">{envio(para, conferir, "btn", "Sim, reativar como pago")}</Confirmar>;
          if (para === "aguardando_pagamento") return envio(para, <p className="suave pequeno">Não achou o Pix? O pedido volta a esperar o pagamento, com pelo menos mais 24 horas de prazo.</p>, "btn claro");
          if (para === "enviado" && de !== "entregue") return envio(para, entrega === "envio" ? (
            <Campo rotulo="Código de rastreio (opcional)" dica="Se ainda não tiver, dá para colocar depois." name="rastreio" defaultValue={rastreio} autoCapitalize="characters" autoComplete="off" spellCheck={false} erro={erro("rastreio")} />
          ) : null, de === "pago" ? "btn claro" : "btn");
          if (para === "cancelado") return (
            <Confirmar key={para} botao="Cancelar pedido">{envio(para, <>
              <p><b>Cancelar o pedido #{numero}?</b> As peças voltam para o estoque.{pagoAntes && " O dinheiro não volta sozinho: devolva o Pix pelo aplicativo do banco."}</p>
              <Area rotulo="Motivo (opcional)" dica="O cliente pode ver este texto no acompanhamento do pedido." name="mensagem" rows={2} maxLength={500} erro={erro("mensagem")} />
            </>, "btn perigo", "Sim, cancelar pedido")}</Confirmar>
          );
          const volta = (de === "enviado" && para === "em_producao") || de === "entregue";
          if (volta) return (
            <Confirmar key={para} botao={rotulo(de, para, entrega)} className="btn claro menor">
              {envio(para, <p>Use isto só se marcou errado. O cliente não recebe mensagem.</p>, "btn", `Sim, ${rotulo(de, para, entrega).toLowerCase()}`)}
            </Confirmar>
          );
          return envio(para, null);
        })}
      </div>
    </section>
  );
}

export function NotaInterna({ id, nota }: { id: string; nota: string }) {
  const { estado, pendente, form, erro } = useFormulario(acaoNota);
  return (
    <section aria-labelledby="t-nota">
      <form {...form} className="pilha">
        <h2 id="t-nota">Anotação da loja</h2>
        <input type="hidden" name="id" value={id} />
        <Area rotulo="Sua anotação" dica="Só você vê. O cliente não recebe." name="nota" defaultValue={nota} rows={3} maxLength={2000} erro={erro("nota")} />
        <Retorno estado={estado} />
        <div><Enviar pendente={pendente} className="btn claro menor">Salvar anotação</Enviar></div>
      </form>
    </section>
  );
}

export function Rastreio({ id, rastreio }: { id: string; rastreio: string }) {
  const { estado, pendente, form, erro } = useFormulario(acaoRastreio);
  return (
    <form {...form} className="pilha">
      <input type="hidden" name="id" value={id} />
      <Campo rotulo="Código de rastreio" name="rastreio" defaultValue={rastreio} autoCapitalize="characters" autoComplete="off" spellCheck={false} erro={erro("rastreio")} />
      <Retorno estado={estado} />
      <div><Enviar pendente={pendente} className="btn claro menor">Salvar rastreio</Enviar></div>
    </form>
  );
}
