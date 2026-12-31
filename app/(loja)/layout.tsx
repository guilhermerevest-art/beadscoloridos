import Link from "next/link";
import "./loja.css";
import { Cabecalho } from "@/components/loja/Cabecalho";
import { obterConfig } from "@/lib/config";
import { formatarTelefone, linkWhats } from "@/lib/texto";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export default async function Loja({ children }: { children: React.ReactNode }) {
  const c = await obterConfig();
  return (
    <>
      <Cabecalho nome={c.nomeLoja} />
      <main id="conteudo" tabIndex={-1}>{children}</main>
      <footer className="rodape">
        <div className="caixa">
          <div className="pilha">
            <h2>{c.nomeLoja}</h2>
            <p className="suave">Peças feitas à mão com hama beads, conta por conta. Pagamento por Pix.</p>
            {(c.vendedorNome || c.vendedorDocumento || c.vendedorEndereco) && (
              <p className="suave pequeno" data-nosnippet="">{[c.vendedorNome, c.vendedorDocumento, c.vendedorEndereco].filter(Boolean).join(" · ")}</p>
            )}
          </div>
          <nav aria-label="Ajuda">
            <h2>Ajuda</h2>
            <ul>
              <li><Link href="/acompanhar">Acompanhar pedido</Link></li>
              <li><Link href="/o-que-sao-hama-beads">O que são hama beads</Link></li>
              <li><Link href="/trocas">Trocas e devoluções</Link></li>
              <li><Link href="/privacidade">Privacidade</Link></li>
            </ul>
          </nav>
          <div>
            <h2>Contato</h2>
            <ul>
              {c.whatsapp && <li><a href={linkWhats(c.whatsapp, "Oi! Vim pelo site.")} target="_blank" rel="noopener">WhatsApp {formatarTelefone(c.whatsapp)}</a></li>}
              {c.instagram && <li><a href={`https://instagram.com/${encodeURIComponent(c.instagram)}`} target="_blank" rel="noopener">Instagram @{c.instagram}</a></li>}
              {c.emailContato && <li><a href={`mailto:${c.emailContato}`}>{c.emailContato}</a></li>}
            </ul>
          </div>
        </div>
      </footer>
    </>
  );
}
