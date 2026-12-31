"use client";
import { acaoAtivar, acaoExcluirProduto, acaoExemplos } from "@/app/admin/(painel)/produtos/actions";
import { Confirmar } from "./Confirmar";
import { Enviar, Retorno, useFormulario } from "./form";

export function BotaoAtivo({ id, ativo, nome }: { id: string; ativo: boolean; nome: string }) {
  const { estado, pendente, form } = useFormulario(acaoAtivar);
  return (
    <form {...form} className="ativo">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="ativo" value={ativo ? "nao" : "sim"} />
      <span className={`etiqueta ${ativo ? "ok" : ""}`}>{ativo ? "Ativo" : "Rascunho"}</span>
      <button className="btn claro menor" disabled={pendente} aria-label={`${ativo ? "Tirar da loja" : "Publicar"}: ${nome}`}>{pendente ? "Salvando..." : ativo ? "Tirar da loja" : "Publicar"}</button>
      <span role="status" className="erro">{estado.erro}</span>
    </form>
  );
}

export function CriarExemplos() {
  const { estado, pendente, form } = useFormulario(acaoExemplos);
  return <form {...form} className="pilha"><Retorno estado={estado} /><div><Enviar pendente={pendente} enviando="Criando exemplos..." className="btn claro">Criar produtos de exemplo</Enviar></div></form>;
}

export function ExcluirProduto({ id, nome }: { id: string; nome: string }) {
  const { estado, pendente, form } = useFormulario(acaoExcluirProduto);
  return (
    <Confirmar botao="Excluir produto">
      <form {...form} className="pilha">
        <input type="hidden" name="id" value={id} />
        <p><b>Excluir {nome}?</b> As fotos e opções também são apagadas. Não dá para desfazer.</p>
        <Retorno estado={estado} />
        <div><Enviar pendente={pendente} enviando="Excluindo..." className="btn perigo">Sim, excluir</Enviar></div>
      </form>
    </Confirmar>
  );
}
