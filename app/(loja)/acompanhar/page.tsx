import type { Metadata } from "next";
import { Procurar } from "@/components/loja/Procurar";
export const metadata: Metadata = { title: "Acompanhar pedido", description: "Digite o número do pedido e o e-mail da compra para ver em que etapa está a sua peça em hama beads.", alternates: { canonical: "/acompanhar" } };
export default function P() {
  return <div className="caixa secao"><div style={{ maxWidth: 520 }} className="pilha"><h1>Acompanhar pedido</h1><p>Digite o número do pedido e o e-mail que você usou na compra.</p><Procurar /></div></div>;
}
