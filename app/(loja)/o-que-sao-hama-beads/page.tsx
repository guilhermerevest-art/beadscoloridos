import type { Metadata } from "next";
import Link from "next/link";
import { Dados } from "@/components/loja/Dados";
import { categoriasVitrine } from "@/lib/catalogo";
import { obterConfig } from "@/lib/config";
import { previa, trilha } from "@/lib/seo";
import { urlSite } from "@/lib/site";
import { linkWhats } from "@/lib/texto";

const caminho = "/o-que-sao-hama-beads";
const title = "O que são hama beads e como as peças são feitas";
const description = "Entenda o que são hama beads (ou perler beads), como as contas viram chaveiros, ímãs e enfeites, os tamanhos que existem e como cuidar da sua peça.";
export const metadata: Metadata = { title, description, alternates: { canonical: caminho }, openGraph: previa({ title, description, url: caminho }) };

export default async function P() {
  const [cats, c] = await Promise.all([categoriasVitrine(), obterConfig()]);
  return (
    <div className="caixa secao"><div className="texto">
      <Dados json={trilha(urlSite(), [["Início", "/"], ["O que são hama beads", caminho]])} />
      <h1>O que são hama beads?</h1>
      <p>Hama beads são continhas de plástico em forma de tubo que, encaixadas em uma placa de pinos e aquecidas com ferro, se unem e formam um desenho. Como cada conta funciona como um ponto de cor, o resultado lembra os pixels dos videogames antigos. Por isso muita gente chama essa arte de pixel art com beads.</p>
      <h2>Hama beads, perler beads e fuse beads são a mesma coisa?</h2>
      <p>Na prática, sim. Hama, Perler e Artkal são marcas diferentes do mesmo tipo de conta. O nome geral, em inglês, é fuse beads: contas que se fundem com o calor. No Brasil, hama beads virou o jeito mais comum de falar.</p>
      <h2>Como uma peça é feita</h2>
      <ol>
        <li><strong>Desenho:</strong> a imagem é transformada em um quadriculado, em que cada quadrinho é uma conta.</li>
        <li><strong>Montagem:</strong> as contas são colocadas à mão, uma por uma, sobre a placa de pinos.</li>
        <li><strong>Calor:</strong> com um papel próprio por cima, o ferro quente derrete a superfície das contas até elas se unirem.</li>
        <li><strong>Acabamento:</strong> a peça esfria sob um peso, para ficar reta, e pode virar chaveiro, ímã, quadro ou enfeite.</li>
      </ol>
      <h2>Quais são os tamanhos</h2>
      <ul>
        <li><strong>Mini:</strong> cerca de 2,5 mm, para desenhos pequenos e cheios de detalhes.</li>
        <li><strong>Midi:</strong> cerca de 5 mm, o tamanho mais usado.</li>
        <li><strong>Maxi:</strong> cerca de 10 mm, pensado para crianças pequenas montarem.</li>
      </ul>
      <h2>Como cuidar da sua peça</h2>
      <ul>
        <li>Limpe com um pano úmido e seque em seguida.</li>
        <li>Deixe longe de calor forte, como fogão, ferro e painel do carro no sol, porque o plástico pode entortar.</li>
        <li>Não dobre nem force: as contas são unidas pela superfície e podem se soltar.</li>
        <li>Mantenha longe de crianças menores de 3 anos, porque a peça tem partes pequenas.</li>
      </ul>
      <h2>Onde comprar peças prontas em hama beads</h2>
      <p>Aqui na loja você encontra peças já montadas, sem precisar comprar contas, placa ou ferro. Veja <Link className="link" href="/produtos">todas as peças</Link>{cats.length > 0 && " ou escolha por tema:"}{!cats.length && "."}</p>
      {cats.length > 0 && <nav className="cats" aria-label="Categorias">{cats.map((k) => <Link key={k.id} href={`/categorias/${k.slug}`}>{k.nome}</Link>)}</nav>}
      {c.whatsapp && <p>Quer um desenho que não está na loja? <a className="link" href={linkWhats(c.whatsapp, "Oi! Queria encomendar uma peça personalizada em hama beads.")} target="_blank" rel="noopener">Mande sua ideia pelo WhatsApp</a>.</p>}
    </div></div>
  );
}
