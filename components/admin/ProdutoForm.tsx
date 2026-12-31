"use client";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { acaoSalvarProduto, type EntradaProduto, type EstadoProduto } from "@/app/admin/(painel)/produtos/actions";
import type { Produto } from "@/lib/catalogo";
import { paraCampo } from "@/lib/dinheiro";
import { Area, Campo, Enviar, Escolha, Marcar, Retorno } from "./form";

type Linha = { chave: string; id: string | null; nome: string; preco: string; estoque: string; sobEncomenda: boolean; original: number | null };
let conta = 0;
const vazia = (): Linha => ({ chave: `nova-${++conta}`, id: null, nome: "", preco: "", estoque: "", sobEncomenda: false, original: null });

export function ProdutoForm({ produto: p, categorias }: { produto: Produto | null; categorias: { id: string; nome: string }[] }) {
  const [d, setD] = useState(() => ({
    nome: p?.nome ?? "", descricao: p?.descricao ?? "", medidas: p?.medidas ?? "", categoriaId: p?.categoria_id ?? "", prazoDias: String(p?.prazo_dias ?? 3),
    personalizavel: p?.personalizavel ?? false, destaque: p?.destaque ?? false, ativo: p?.ativo ?? false,
  }));
  const [originais] = useState(() => p?.opcoes.map((o) => o.id) ?? []);
  const [linhas, setLinhas] = useState<Linha[]>(() => p?.opcoes.length
    ? p.opcoes.map((o) => ({ chave: o.id, id: o.id, nome: o.nome, preco: paraCampo(o.preco), estoque: o.estoque == null ? "" : String(o.estoque), sobEncomenda: o.estoque == null, original: o.estoque }))
    : [{ ...vazia(), chave: "primeira" }]);
  const formRef = useRef<HTMLFormElement>(null);

  const [estado, enviar, pendente] = useActionState<EstadoProduto, EntradaProduto>(async (anterior, entrada) => {
    try {
      return await acaoSalvarProduto(anterior, entrada);
    } catch (e) {
      unstable_rethrow(e);
      return { erro: "Não foi possível salvar. Confira sua internet e tente de novo." };
    }
  }, {});
  useEffect(() => {
    const c = estado.conflitos;
    if (c) setLinhas((ls) => ls.map((l) => l.id && l.id in c ? { ...l, original: c[l.id]!, sobEncomenda: c[l.id] == null, estoque: c[l.id] == null ? "" : String(c[l.id]) } : l));
    if (estado.campos) formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [estado]);

  const mudar = (m: Partial<typeof d>) => setD((a) => ({ ...a, ...m }));
  const mudarLinha = (i: number, m: Partial<Linha>) => setLinhas((ls) => ls.map((l, k) => (k === i ? { ...l, ...m } : l)));
  const mover = (i: number, passo: number) => setLinhas((ls) => { const n = [...ls]; [n[i], n[i + passo]] = [n[i + passo]!, n[i]!]; return n; });
  // Os erros vêm pela posição que a linha tinha no envio; guardamos a chave para não trocarem de dono.
  const [enviadas, setEnviadas] = useState<string[]>([]);
  const erro = (campo: string) => estado.campos?.[campo];
  const erroLinha = (l: Linha, campo: string) => { const i = enviadas.indexOf(l.chave); return i < 0 ? undefined : erro(`opcoes.${i}.${campo}`); };

  function salvar(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    // Uma linha nova deixada toda em branco não conta como opção.
    const usadas = linhas.filter((l) => l.id || l.nome.trim() || l.preco.trim() || l.estoque.trim() || (d.ativo && linhas.length === 1));
    setEnviadas(usadas.map((l) => l.chave));
    const entrada: EntradaProduto = {
      id: p?.id ?? null, ...d, categoriaId: d.categoriaId || null, originais,
      opcoes: usadas.map((l) => ({ id: l.id, nome: l.nome, preco: l.preco, estoque: l.sobEncomenda ? null : l.estoque, estoqueOriginal: l.original })),
    };
    startTransition(() => enviar(entrada));
  }

  return (
    <form ref={formRef} onSubmit={salvar} noValidate className="pilha folgada">
      <section className="pilha" aria-labelledby="t-sobre">
        <h2 id="t-sobre">Sobre a peça</h2>
        <Campo rotulo="Nome" value={d.nome} onChange={(e) => mudar({ nome: e.target.value })} maxLength={120} erro={erro("nome")} />
        <Area rotulo="Descrição" dica="Conte como é a peça, as cores e para que serve." value={d.descricao} onChange={(e) => mudar({ descricao: e.target.value })} rows={5} maxLength={4000} erro={erro("descricao")} />
        <div className="grade2">
          <Campo rotulo="Medidas" dica="Por exemplo: 6 x 5 cm" value={d.medidas} onChange={(e) => mudar({ medidas: e.target.value })} maxLength={200} erro={erro("medidas")} />
          <Campo rotulo="Prazo para produzir (dias)" dica="Antes de enviar ou retirar" value={d.prazoDias} onChange={(e) => mudar({ prazoDias: e.target.value })} inputMode="numeric" maxLength={3} erro={erro("prazoDias")} />
        </div>
        <Escolha rotulo="Categoria" value={d.categoriaId} onChange={(e) => mudar({ categoriaId: e.target.value })} erro={erro("categoriaId")}>
          <option value="">Sem categoria</option>
          {categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
        </Escolha>
        {!categorias.length && <p className="suave pequeno">Você ainda não tem categorias. <Link href="/admin/categorias">Criar categorias</Link></p>}
      </section>

      <section className="pilha" aria-labelledby="t-opcoes">
        <div className="pilha curta"><h2 id="t-opcoes">Preço e estoque</h2><p className="suave">Se a peça tem tamanhos ou cores com preço diferente, adicione uma opção para cada.</p></div>
        {erro("opcoes") && <p className="erro">{erro("opcoes")}</p>}
        <ul className="opcoes">
          {linhas.map((l, i) => {
            const n = l.nome || `opção ${i + 1}`;
            return (
              <li key={l.chave} className="pilha" role="group" aria-label={`Opção ${i + 1}`}>
                <Campo rotulo={linhas.length > 1 ? "Nome da opção" : "Nome da opção (não precisa se for uma só)"} placeholder="Ex.: Pequeno" value={l.nome} onChange={(e) => mudarLinha(i, { nome: e.target.value })} maxLength={80} erro={erroLinha(l, "nome")} />
                <div className="grade2 juntos">
                  <Campo rotulo="Preço (R$)" placeholder="19,90" value={l.preco} onChange={(e) => mudarLinha(i, { preco: e.target.value })} inputMode="decimal" maxLength={20} erro={erroLinha(l, "preco")} />
                  {!l.sobEncomenda && <Campo rotulo="Estoque" placeholder="0" value={l.estoque} onChange={(e) => mudarLinha(i, { estoque: e.target.value })} inputMode="numeric" maxLength={6} erro={erroLinha(l, "estoque")} />}
                </div>
                <Marcar rotulo="Feito sob encomenda" dica="Vende sem limite de quantidade" checked={l.sobEncomenda} onChange={(e) => mudarLinha(i, { sobEncomenda: e.target.checked })} />
                {l.sobEncomenda && erroLinha(l, "estoque") && <p className="erro">{erroLinha(l, "estoque")}</p>}
                {(linhas.length > 1 || l.id) && (
                  <div className="linha">
                    {linhas.length > 1 && <>
                      <button type="button" className="btn claro menor" disabled={i === 0} onClick={() => mover(i, -1)} aria-label={`Subir ${n}`}>Subir</button>
                      <button type="button" className="btn claro menor" disabled={i === linhas.length - 1} onClick={() => mover(i, 1)} aria-label={`Descer ${n}`}>Descer</button>
                    </>}
                    <button type="button" className="btn perigo menor" onClick={() => setLinhas((ls) => ls.filter((_, k) => k !== i))} aria-label={`Remover ${n}`}>Remover</button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        {!linhas.length && <p className="aviso">Sem opções, o produto fica como rascunho.</p>}
        <div><button type="button" className="btn claro menor" onClick={() => setLinhas((ls) => [...ls, vazia()])}>Adicionar opção</button></div>
      </section>

      <section className="pilha curta" aria-labelledby="t-loja">
        <h2 id="t-loja">Na loja</h2>
        <Marcar rotulo="Mostrar na loja" dica="Desmarcado, fica como rascunho e só você vê" checked={d.ativo} onChange={(e) => mudar({ ativo: e.target.checked })} />
        <Marcar rotulo="Colocar em destaque" dica="Aparece na página inicial" checked={d.destaque} onChange={(e) => mudar({ destaque: e.target.checked })} />
        <Marcar rotulo="Aceita personalização" dica="O cliente pode escrever um nome, uma cor ou uma ideia" checked={d.personalizavel} onChange={(e) => mudar({ personalizavel: e.target.checked })} />
      </section>

      <div className="salvar pilha">
        <Retorno estado={estado} />
        <Enviar pendente={pendente}>Salvar produto</Enviar>
      </div>
    </form>
  );
}
