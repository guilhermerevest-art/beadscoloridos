import type { Metadata } from "next";
import Link from "next/link";
import { exigirAdmin } from "@/lib/auth";
import { todasCategorias } from "@/lib/catalogo";
import { ProdutoForm } from "@/components/admin/ProdutoForm";

export const metadata: Metadata = { title: "Novo produto" };

export default async function Novo() {
  await exigirAdmin();
  const categorias = await todasCategorias();
  return (
    <div className="pilha folgada estreito">
      <div className="pilha curta"><Link href="/admin/produtos" className="alvo">Voltar para produtos</Link><h1>Novo produto</h1><p className="suave">Salve primeiro. As fotos entram na próxima tela.</p></div>
      <ProdutoForm produto={null} categorias={categorias.map(({ id, nome }) => ({ id, nome }))} />
    </div>
  );
}
