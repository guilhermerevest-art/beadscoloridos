import type { Metadata } from "next";
import Link from "next/link";
import { after } from "next/server";
import { exigirAdmin } from "@/lib/auth";
import { processarAvisos } from "@/lib/avisos";
import { reais } from "@/lib/dinheiro";
import { expirarVencidos, listarPedidos } from "@/lib/pedidos";
import { rotuloStatus, STATUS, type Status } from "@/lib/status";
import { dataHora } from "@/lib/texto";
import { Filtros } from "@/components/admin/Filtros";
import { EtiquetaStatus } from "@/components/admin/EtiquetaStatus";

export const metadata: Metadata = { title: "Pedidos" };

const um = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

export default async function Pedidos({ searchParams }: PageProps<"/admin/pedidos">) {
  await exigirAdmin();
  const q = await searchParams;
  const status = (STATUS as readonly string[]).includes(um(q.status)) ? (um(q.status) as Status) : undefined;
  const busca = um(q.busca).trim().slice(0, 80);
  const pagina = Math.min(10_000, Math.max(1, Math.trunc(Number(um(q.pagina))) || 1));
  await expirarVencidos();
  after(() => processarAvisos());
  const { pedidos, total, porPagina } = await listarPedidos({ status, busca, pagina });
  const paginas = Math.max(1, Math.ceil(total / porPagina));
  const link = (m: { status?: Status | null; pagina?: number }) => {
    const p = new URLSearchParams();
    const s = m.status === undefined ? status : m.status;
    if (s) p.set("status", s);
    if (busca) p.set("busca", busca);
    if (m.pagina && m.pagina > 1) p.set("pagina", String(m.pagina));
    return `/admin/pedidos${p.size ? `?${p}` : ""}`;
  };

  return (
    <div className="pilha">
      <h1>Pedidos</h1>
      <form action="/admin/pedidos" className="busca" role="search">
        {status && <input type="hidden" name="status" value={status} />}
        <label htmlFor="busca" className="so-leitor">Buscar pedido por número, nome, e-mail ou telefone</label>
        <input id="busca" name="busca" type="search" defaultValue={busca} key={busca} placeholder="Número, nome ou telefone" />
        <button className="btn claro">Buscar</button>
      </form>
      <nav aria-label="Filtrar por situação">
        <Filtros atual={status ?? ""}>
          <li><Link href={link({ status: null })} aria-current={!status ? "true" : undefined}>Todos</Link></li>
          {STATUS.map((s) => <li key={s}><Link href={link({ status: s })} aria-current={s === status ? "true" : undefined}>{rotuloStatus(s)}</Link></li>)}
        </Filtros>
      </nav>
      <p className="suave" role="status">{total === 1 ? "1 pedido" : `${total} pedidos`}{busca && ` para "${busca}"`}</p>

      {pedidos.length ? (
        <ul className="pedidos">
          {pedidos.map((p) => (
            <li key={p.id}>
              <Link href={`/admin/pedidos/${p.id}`}>
                <span className="quem"><b>#{p.numero} {p.cliente_nome}</b>
                  <span className="suave pequeno bloco">{dataHora(p.criado_em)}, {p.pecas === 1 ? "1 peça" : `${p.pecas} peças`}, {p.entrega === "retirada" ? "retirada" : "envio"}</span></span>
                <EtiquetaStatus status={p.status} entrega={p.entrega} />
                <b className="valor">{reais(p.total)}</b>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="vazio pilha">
          {status || busca || pagina > 1 ? <><p>Nenhum pedido encontrado com esse filtro.</p><div><Link href="/admin/pedidos" className="btn claro menor">Ver todos os pedidos</Link></div></>
            : <p>Você ainda não tem pedidos. Quando alguém comprar, o pedido aparece aqui.</p>}
        </div>
      )}

      {paginas > 1 && (
        <nav className="linha entre" aria-label="Páginas">
          {pagina > 1 ? <Link className="btn claro menor" href={link({ pagina: pagina - 1 })}>Anterior</Link> : <span />}
          <span>Página {pagina} de {paginas}</span>
          {pagina < paginas ? <Link className="btn claro menor" href={link({ pagina: pagina + 1 })}>Próxima</Link> : <span />}
        </nav>
      )}
    </div>
  );
}
