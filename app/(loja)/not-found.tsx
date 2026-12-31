import Link from "next/link";
import { Contas } from "@/components/loja/Contas";
export default function N() {
  return <div className="caixa secao"><div className="vazio"><Contas className="arte" nome="estrela" alt="" pino="#f3c9dc" /><h1>Não achamos esta página</h1><p>O endereço pode ter mudado ou a peça saiu da loja.</p><Link className="btn" href="/produtos">Ver produtos</Link></div></div>;
}
