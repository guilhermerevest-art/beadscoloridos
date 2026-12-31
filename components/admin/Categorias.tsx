"use client";
import { acaoCriarCategoria, acaoExcluirCategoria, acaoMoverCategoria, acaoRenomearCategoria } from "@/app/admin/(painel)/categorias/actions";
import { Confirmar } from "./Confirmar";
import { Campo, Enviar, Retorno, useFormulario } from "./form";

export function NovaCategoria() {
  const { estado, pendente, form, erro } = useFormulario(acaoCriarCategoria, (f) => f.reset());
  return (
    <form {...form} className="pilha">
      <Campo rotulo="Nova categoria" name="nome" maxLength={60} placeholder="Ex.: Chaveiros" erro={erro("nome")} />
      <Retorno estado={estado.campos ? {} : estado} />
      <div><Enviar pendente={pendente} enviando="Criando...">Criar categoria</Enviar></div>
    </form>
  );
}

export function LinhaCategoria({ id, nome, produtos, primeira, ultima }: { id: string; nome: string; produtos: number; primeira: boolean; ultima: boolean }) {
  const renomear = useFormulario(acaoRenomearCategoria);
  const mover = useFormulario(acaoMoverCategoria);
  const excluir = useFormulario(acaoExcluirCategoria);
  const seta = (passo: number, texto: string, fim: boolean) => (
    <form {...mover.form}>
      <input type="hidden" name="id" value={id} /><input type="hidden" name="passo" value={passo} />
      <button className="btn claro menor" disabled={fim || mover.pendente} aria-label={`${texto} ${nome}`}>{texto}</button>
    </form>
  );
  return (
    <li className="pilha">
      <form {...renomear.form} className="pilha">
        <input type="hidden" name="id" value={id} />
        <Campo rotulo={<>Nome<span className="so-leitor"> da categoria {nome}</span></>} dica={produtos === 0 ? "Nenhum produto" : produtos === 1 ? "1 produto" : `${produtos} produtos`} name="nome" defaultValue={nome} maxLength={60} erro={renomear.erro("nome")} />
        <Retorno estado={renomear.estado.campos ? {} : renomear.estado} />
        <div><Enviar pendente={renomear.pendente} className="btn claro menor">Salvar nome</Enviar></div>
      </form>
      <Retorno estado={{ erro: mover.estado.erro ?? excluir.estado.erro }} />
      <div className="linha">
        {seta(-1, "Subir", primeira)}
        {seta(1, "Descer", ultima)}
        <Confirmar botao="Excluir" rotuloAcessivel={`Excluir ${nome}`}>
          <form {...excluir.form} className="pilha">
            <input type="hidden" name="id" value={id} />
            <p><b>Excluir a categoria {nome}?</b>{produtos > 0 && ` ${produtos === 1 ? "O produto dela continua" : "Os produtos dela continuam"} na loja, sem categoria.`}</p>
            <div><Enviar pendente={excluir.pendente} enviando="Excluindo..." className="btn perigo menor">Sim, excluir</Enviar></div>
          </form>
        </Confirmar>
      </div>
    </li>
  );
}
