import type { Metadata } from "next";
import { obterConfig } from "@/lib/config";
export const metadata: Metadata = { title: "Privacidade", description: "Quais dados a Beads Coloridos guarda de quem compra, com quem compartilha e como pedir para ver, corrigir ou apagar.", alternates: { canonical: "/privacidade" } };
export default async function P() {
  const c = await obterConfig();
  return (
    <div className="caixa secao"><div className="texto">
      <h1>Privacidade</h1>
      <p>Esta página explica como {c.vendedorNome || c.nomeLoja} usa os dados de quem compra aqui.</p>
      <h2>O que guardamos</h2>
      <ul><li>Nome, e-mail e telefone, para identificar o pedido e falar com você.</li><li>Endereço, para calcular o frete e entregar.</li><li>Os itens, recados e valores do pedido.</li></ul>
      <p>Não pedimos dados de cartão nem do seu banco: o Pix é feito no aplicativo do seu banco.</p>
      <h2>Com quem compartilhamos</h2>
      <ul><li>Com a transportadora ou os Correios, o necessário para a entrega.</li><li>Com o serviço ViaCEP, só o CEP, para preencher o endereço.</li><li>Com o serviço de mensagens da loja, seu telefone e o resumo do pedido, para avisar pelo WhatsApp.</li><li>Com as empresas que hospedam o site e o banco de dados.</li></ul>
      <p>Não vendemos seus dados nem usamos rastreadores de propaganda.</p>
      <h2>Neste aparelho</h2>
      <p>O carrinho fica guardado no seu navegador até você finalizar a compra ou esvaziar.</p>
      <h2>Seus direitos</h2>
      <p>Você pode pedir para ver, corrigir ou apagar seus dados pelos contatos no fim da página. Podemos manter o que a lei exige, como registros de venda.</p>
    </div></div>
  );
}
