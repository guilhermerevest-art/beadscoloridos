"use client";
import { useState, type ReactNode } from "react";
import { acaoEntrega, acaoLoja, acaoPix, acaoSenha, acaoVendedor } from "@/app/admin/(painel)/configuracoes/actions";
import type { configSemSegredo } from "@/lib/config";
import { paraCampo } from "@/lib/dinheiro";
import { REGIOES, type Regiao } from "@/lib/frete";
import { formatarTelefone } from "@/lib/texto";
import { Area, Campo, Enviar, Escolha, Marcar, Retorno, useFormulario } from "./form";

type C = { c: ReturnType<typeof configSemSegredo> };

function Secao({ id, titulo, texto, children }: { id: string; titulo: string; texto?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="pilha secao-config" aria-labelledby={`t-${id}`}>
      <div className="pilha curta"><h2 id={`t-${id}`}>{titulo}</h2>{texto && <p className="suave">{texto}</p>}</div>
      {children}
    </section>
  );
}

export function Loja({ c }: C) {
  const { estado, pendente, form, erro } = useFormulario(acaoLoja);
  return (
    <Secao id="loja" titulo="Loja">
      <form {...form} className="pilha">
        <Campo rotulo="Nome da loja" name="nomeLoja" defaultValue={c.nomeLoja} maxLength={60} erro={erro("nomeLoja")} />
        <Campo rotulo="WhatsApp da loja" dica="Com DDD. É onde você recebe os pedidos e onde os clientes falam com você." name="whatsapp" type="tel" inputMode="tel" defaultValue={formatarTelefone(c.whatsapp)} maxLength={30} erro={erro("whatsapp")} />
        <Campo rotulo="Instagram (opcional)" dica="Só o nome do perfil." name="instagram" defaultValue={c.instagram} autoCapitalize="none" spellCheck={false} erro={erro("instagram")} />
        <Campo rotulo="E-mail para contato (opcional)" name="emailContato" type="email" defaultValue={c.emailContato} maxLength={160} erro={erro("emailContato")} />
        <Retorno estado={estado} />
        <div><Enviar pendente={pendente}>Salvar loja</Enviar></div>
      </form>
    </Secao>
  );
}

export function Vendedor({ c }: C) {
  const { estado, pendente, form, erro } = useFormulario(acaoVendedor);
  return (
    <Secao id="vendedor" titulo="Dados do vendedor" texto="A lei brasileira (Decreto 7.962 de 2013) pede que toda loja na internet mostre quem está vendendo: nome, CPF ou CNPJ e endereço. O que você salvar aqui aparece para todos no site.">
      <form {...form} className="pilha">
        <Campo rotulo="Nome completo ou razão social" name="vendedorNome" defaultValue={c.vendedorNome} maxLength={120} erro={erro("vendedorNome")} />
        <Campo rotulo="CPF ou CNPJ" name="vendedorDocumento" defaultValue={c.vendedorDocumento} maxLength={30} autoComplete="off" erro={erro("vendedorDocumento")} />
        <Area rotulo="Endereço" dica="Rua, número, bairro, cidade, estado e CEP." name="vendedorEndereco" defaultValue={c.vendedorEndereco} rows={3} maxLength={300} erro={erro("vendedorEndereco")} />
        <Retorno estado={estado} />
        <div><Enviar pendente={pendente}>Salvar dados do vendedor</Enviar></div>
      </form>
    </Secao>
  );
}

const EXEMPLO = { cpf: "000.000.000-00", cnpj: "00.000.000/0000-00", email: "voce@exemplo.com", telefone: "(34) 99999-9999", aleatoria: "Cole aqui a chave que o banco criou" };
export function Pix({ c, children }: C & { children: ReactNode }) {
  const { estado, pendente, form, erro } = useFormulario(acaoPix);
  const [tipo, setTipo] = useState<string>(c.pixTipo ?? "");
  return (
    <Secao id="pix" titulo="Pix" texto="Os clientes pagam direto para esta chave.">
      <p className="aviso"><b>Quem compra consegue ver a chave.</b> Se você usa o CPF ou o telefone, prefira uma chave aleatória: ela recebe do mesmo jeito e não mostra seus dados. Você cria uma de graça no aplicativo do banco, em Pix, Minhas chaves.</p>
      <form {...form} className="pilha">
        <Escolha rotulo="Tipo da chave" name="pixTipo" value={tipo} onChange={(e) => setTipo(e.target.value)} erro={erro("pixTipo")}>
          <option value="" disabled>Escolha</option>
          <option value="aleatoria">Chave aleatória (mais privada)</option>
          <option value="cpf">CPF</option><option value="cnpj">CNPJ</option><option value="email">E-mail</option><option value="telefone">Telefone</option>
        </Escolha>
        <Campo rotulo="Chave Pix" name="pixChave" defaultValue={c.pixChave} placeholder={EXEMPLO[tipo as keyof typeof EXEMPLO]} maxLength={100} autoComplete="off" autoCapitalize="none" spellCheck={false} erro={erro("pixChave")} />
        <Campo rotulo="Nome de quem recebe" dica="Como está na conta do banco. O banco mostra até 25 letras." name="pixNome" defaultValue={c.pixNome} maxLength={60} erro={erro("pixNome")} />
        <Campo rotulo="Cidade" name="pixCidade" defaultValue={c.pixCidade} maxLength={60} erro={erro("pixCidade")} />
        <p className="suave pequeno">Se trocar a chave, os pedidos já feitos continuam com o código antigo.</p>
        <Retorno estado={estado} />
        <div><Enviar pendente={pendente}>Salvar Pix</Enviar></div>
      </form>
      {children}
    </Secao>
  );
}

export function Entrega({ c }: C) {
  const { estado, pendente, form, erro } = useFormulario(acaoEntrega);
  const [retira, setRetira] = useState(c.retiradaAtiva);
  return (
    <Secao id="entrega" titulo="Entrega" texto="Diga quanto custa enviar para cada região do Brasil.">
      <form {...form} className="pilha">
        <fieldset>
          <legend className="menor">Frete por região (R$)</legend>
          <p className="suave pequeno dica-grupo" id="d-frete">Deixe em branco a região que você não atende. Digite 0 para frete grátis.</p>
          <div className="grade2 juntos">
            {(Object.keys(REGIOES) as Regiao[]).map((r) => <Campo key={r} rotulo={REGIOES[r]} name={r} defaultValue={paraCampo(c.frete[r])} inputMode="decimal" placeholder="Não atende" maxLength={20} erro={erro(r)} />)}
          </div>
        </fieldset>
        <Campo rotulo="Frete grátis a partir de (R$)" dica="Deixe em branco se não quiser oferecer. Vale só nas regiões que você atende." name="freteGratisAcima" defaultValue={paraCampo(c.freteGratisAcima)} inputMode="decimal" maxLength={20} erro={erro("freteGratisAcima")} />
        <Marcar rotulo="Aceitar retirada" dica="O cliente busca o pedido com você, sem frete" name="retiradaAtiva" checked={retira} onChange={(e) => setRetira(e.target.checked)} />
        <div hidden={!retira}>
          <Area rotulo="Onde e quando retirar" dica="O cliente vê este texto. Se for na sua casa, combine o endereço pelo WhatsApp e coloque só o bairro." name="retiradaTexto" defaultValue={c.retiradaTexto} rows={3} maxLength={500} erro={erro("retiradaTexto")} />
        </div>
        <Campo rotulo="Prazo para o cliente pagar (horas)" dica="Depois disso, o pedido é cancelado e as peças voltam para o estoque." name="horasParaPagar" defaultValue={c.horasParaPagar} inputMode="numeric" maxLength={3} erro={erro("horasParaPagar")} />
        <Retorno estado={estado} />
        <div><Enviar pendente={pendente}>Salvar entrega</Enviar></div>
      </form>
    </Secao>
  );
}

export function Senha() {
  const { estado, pendente, form, erro } = useFormulario(acaoSenha, (f) => f.reset());
  return (
    <Secao id="senha" titulo="Senha">
      <form {...form} className="pilha">
        <Campo rotulo="Senha atual" name="atual" type="password" autoComplete="current-password" erro={erro("atual")} />
        <Campo rotulo="Nova senha" dica="Pelo menos 10 caracteres." name="nova" type="password" autoComplete="new-password" erro={erro("nova")} />
        <Campo rotulo="Repita a nova senha" name="repetir" type="password" autoComplete="new-password" erro={erro("repetir")} />
        <Retorno estado={estado} />
        <div><Enviar pendente={pendente}>Trocar senha</Enviar></div>
      </form>
    </Secao>
  );
}
