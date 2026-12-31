import type { Metadata } from "next";
import Link from "next/link";
import { Contas } from "@/components/loja/Contas";
import { Grade } from "@/components/loja/Card";
import { Dados } from "@/components/loja/Dados";
import { categoriasVitrine, listarVitrine } from "@/lib/catalogo";
import { obterConfig } from "@/lib/config";
import { dadosLoja } from "@/lib/seo";
import { urlSite } from "@/lib/site";
import { linkWhats } from "@/lib/texto";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function Inicio() {
  const [destaques, c, cats] = await Promise.all([listarVitrine({ destaque: true, limite: 8 }), obterConfig(), categoriasVitrine()]);
  const produtos = destaques.length ? destaques : await listarVitrine({ limite: 8 });
  const whats = c.whatsapp && linkWhats(c.whatsapp, "Oi! Queria encomendar uma peça personalizada em hama beads.");
  return (
    <>
      <Dados json={dadosLoja(urlSite(), c)} />
      <section className="abre">
        <div className="caixa">
          <div className="pilha" style={{ gap: 22 }}>
            <h1>Arte em hama beads, montada conta por conta</h1>
            <p>Personagens, bichinhos, letras, chaveiros e ímãs feitos à mão para presentear ou colorir a sua casa.</p>
            <div className="linha"><Link className="btn" href="/produtos">Ver produtos</Link></div>
          </div>
          <Contas className="placa" nome="tucano" alt="Tucano colorido montado com hama beads sobre uma placa de pinos" principal />
        </div>
      </section>
      <section className="secao" aria-labelledby="t-destaques">
        <div className="caixa pilha" style={{ gap: 26 }}>
          {produtos.length ? (
            <>
              <div className="linha entre"><h2 id="t-destaques">{destaques.length ? "Escolhidos da loja" : "Novidades"}</h2><Link className="link" href="/produtos">Ver todos</Link></div>
              <Grade produtos={produtos} />
            </>
          ) : (
            <div className="vazio">
              <Contas className="arte" nome="coracao" alt="" />
              <h2 id="t-destaques">As primeiras peças estão a caminho</h2>
              <p>Estamos preparando a vitrine. Volte em breve para ver as novidades.</p>
            </div>
          )}
        </div>
      </section>
      {cats.length > 0 && (
        <section className="secao" style={{ paddingTop: 0 }} aria-labelledby="t-categorias">
          <div className="caixa pilha" style={{ gap: 22 }}>
            <h2 id="t-categorias">Compre por tema</h2>
            <nav className="cats" aria-labelledby="t-categorias">{cats.map((k) => <Link key={k.id} href={`/categorias/${k.slug}`}>{k.nome}</Link>)}</nav>
            <p style={{ maxWidth: "68ch" }}>Hama beads são continhas coloridas encaixadas uma a uma e unidas com calor, como uma pixel art que dá para segurar. <Link className="link" href="/o-que-sao-hama-beads">Veja como as peças são feitas</Link>.</p>
          </div>
        </section>
      )}
      <section className="passos secao">
        <div className="caixa">
          <h2>Como comprar</h2>
          <ol>
            <li style={{ "--c": "#ffd23f" } as React.CSSProperties}><span className="conta" aria-hidden="true" /><h3>Escolha as peças</h3><p>Coloque no carrinho e diga como quer receber. Não precisa criar conta.</p></li>
            <li style={{ "--c": "#14b3a6" } as React.CSSProperties}><span className="conta" aria-hidden="true" /><h3>Pague com Pix</h3><p>Leia o QR Code ou copie o código, já com o valor certo do pedido.</p></li>
            <li style={{ "--c": "#ff8fbd" } as React.CSSProperties}><span className="conta" aria-hidden="true" /><h3>Acompanhe o pedido</h3><p>Veja cada etapa na página do pedido, da confirmação do Pix até a entrega.</p></li>
          </ol>
        </div>
      </section>
      {whats && (
        <section className="encomenda secao">
          <div className="caixa">
            <div className="pilha" style={{ justifyItems: "start" }}>
              <h2>Quer uma peça só sua?</h2>
              <p style={{ maxWidth: "52ch" }}>Mande sua ideia pelo WhatsApp: um nome, um bichinho ou um desenho de que você gosta. A gente diz se dá para montar, quanto custa e em quanto tempo fica pronta.</p>
              <a className="btn" href={whats} target="_blank" rel="noopener">Pedir pelo WhatsApp</a>
            </div>
            <Contas className="arte" nome="arcoiris" alt="" />
          </div>
        </section>
      )}
    </>
  );
}
