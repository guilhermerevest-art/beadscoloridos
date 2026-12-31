import Link from "next/link";
import { exigirAdmin } from "@/lib/auth";
import { obterConfig } from "@/lib/config";
import { Nav } from "@/components/admin/Nav";
import { acaoSair } from "../actions";

export const maxDuration = 60;

export default async function LayoutPainel({ children }: { children: React.ReactNode }) {
  await exigirAdmin();
  const { nomeLoja } = await obterConfig();
  return (
    <div className="adm-grade">
      <a href="#conteudo" className="pular">Pular para o conteúdo</a>
      <header className="adm-lado">
        <Link href="/admin" className="adm-marca">{nomeLoja}</Link>
        <div className="adm-extras">
          <a href="/" target="_blank" rel="noopener">Ver loja<span className="so-leitor"> (abre em outra aba)</span></a>
          <form action={acaoSair}><button type="submit">Sair</button></form>
        </div>
        <Nav />
      </header>
      <main id="conteudo" className="adm-conteudo">{children}</main>
    </div>
  );
}
