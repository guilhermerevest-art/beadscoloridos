import type { Metadata } from "next";
import { exigirAdmin } from "@/lib/auth";
import { todasCategorias } from "@/lib/catalogo";
import { LinhaCategoria, NovaCategoria } from "@/components/admin/Categorias";

export const metadata: Metadata = { title: "Categorias" };

export default async function Categorias() {
  await exigirAdmin();
  const lista = await todasCategorias();
  return (
    <div className="pilha folgada estreito">
      <div className="pilha curta"><h1>Categorias</h1><p className="suave">Servem para organizar a loja, como Chaveiros, Ímãs e Quadros. A loja só mostra as que têm produto publicado.</p></div>
      <NovaCategoria />
      {lista.length ? (
        <ul className="categorias">
          {lista.map((c, i) => <LinhaCategoria key={c.id} id={c.id} nome={c.nome} produtos={c.produtos} primeira={i === 0} ultima={i === lista.length - 1} />)}
        </ul>
      ) : <div className="vazio"><p>Nenhuma categoria ainda. Crie a primeira acima.</p></div>}
    </div>
  );
}
