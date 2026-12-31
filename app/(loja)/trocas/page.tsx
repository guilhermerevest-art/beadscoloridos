import type { Metadata } from "next";
import { obterConfig } from "@/lib/config";
export const metadata: Metadata = { title: "Trocas e devoluções", description: "Como trocar ou devolver uma peça da Beads Coloridos: desistência em até 7 dias, com reembolso por Pix, e 90 dias para avisar sobre defeito.", alternates: { canonical: "/trocas" } };
export default async function P() {
  const c = await obterConfig();
  const canal = c.whatsapp ? "pelo WhatsApp que está no fim da página" : c.emailContato ? `pelo e-mail ${c.emailContato}` : "pelos contatos no fim da página";
  return (
    <div className="caixa secao"><div className="texto">
      <h1>Trocas e devoluções</h1>
      <h2>Desistência em até 7 dias</h2>
      <p>Pela lei brasileira, você pode desistir da compra feita pela internet em até 7 dias depois de receber a peça. Fale com a gente {canal} e informe o número do pedido. Devolvemos o valor pago, incluindo o frete, por Pix.</p>
      <h2>Peça com defeito ou danificada</h2>
      <p>Se a peça chegar quebrada ou com defeito, mande uma foto junto com o número do pedido. Você tem até 90 dias para avisar. Consertamos, trocamos ou devolvemos o valor.</p>
      <h2>Peças feitas à mão</h2>
      <p>Cada peça é montada manualmente, então pequenas diferenças de cor e acabamento em relação à foto são normais.</p>
    </div></div>
  );
}
