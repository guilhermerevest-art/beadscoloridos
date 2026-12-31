import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirAdmin } from "@/lib/auth";
import { produtoPorId, todasCategorias } from "@/lib/catalogo";
import { MAX_FOTOS } from "@/lib/fotos";
import { ExcluirProduto } from "@/components/admin/ProdutoLista";
import { FotosProduto } from "@/components/admin/FotosProduto";
import { ProdutoForm } from "@/components/admin/ProdutoForm";

export const metadata: Metadata = { title: "Editar produto" };

export default async function Editar({ params, searchParams }: PageProps<"/admin/produtos/[id]">) {
  await exigirAdmin();
  const [{ id }, { salvo, novo }] = await Promise.all([params, searchParams]);
  const [p, categorias] = await Promise.all([produtoPorId(id), todasCategorias()]);
  if (!p) notFound();
  return (
    <div className="pilha folgada estreito">
      <div className="pilha curta">
        <Link href="/admin/produtos" className="alvo">Voltar para produtos</Link>
        <div className="linha"><h1>{p.nome}</h1><span className={`etiqueta ${p.ativo ? "ok" : ""}`}>{p.ativo ? "Ativo" : "Rascunho"}</span></div>
        {p.ativo && <a href={`/produtos/${p.slug}`} target="_blank" rel="noopener" className="alvo">Ver na loja</a>}
      </div>
      {salvo && <p className="aviso ok" role="status" key={`aviso-${salvo}`}>{novo && !p.imagens.length ? "Produto salvo. Agora adicione as fotos." : "Produto salvo."}</p>}
      <FotosProduto produtoId={p.id} imagens={p.imagens} maximo={MAX_FOTOS} />
      {/* key: depois de salvar, o formulário recomeça com os números novos do estoque */}
      <ProdutoForm key={`form-${salvo ?? ""}`} produto={p} categorias={categorias.map(({ id: c, nome }) => ({ id: c, nome }))} />
      <section className="pilha perigo-zona" aria-labelledby="t-excluir">
        <h2 id="t-excluir">Excluir produto</h2>
        <p className="suave">Pedidos já feitos continuam com o nome e o preço da peça. Se quiser só esconder da loja, desmarque "Mostrar na loja".</p>
        <ExcluirProduto id={p.id} nome={p.nome} />
      </section>
    </div>
  );
}
