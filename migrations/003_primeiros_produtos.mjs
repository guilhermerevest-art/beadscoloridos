// Primeiras peças da loja, todas sob encomenda. Pula o que já existir com o mesmo endereço.
import { readFile } from "node:fs/promises";

const PRECO = 990;
const PERSONAGENS = ["Personagens", "personagens"], ESCUDOS = ["Escudos de times", "escudos-de-times"];
const montada = "Peça montada à mão com hama beads, conta por conta.";
const PRODUTOS = [
  ["Stitch", "stitch", PERSONAGENS, `Stitch sentado, em azul com a orelha rosa. ${montada} Tem uma alcinha de contas para pendurar.`, true],
  ["Homem-Aranha", "homem-aranha", PERSONAGENS, `Homem-Aranha em vermelho e azul. ${montada} Tem uma alcinha de contas para pendurar.`, true],
  ["Snoopy com girassol", "snoopy-com-girassol", PERSONAGENS, `Snoopy segurando um girassol. ${montada} Tem uma alcinha de contas para pendurar.`, true],
  ["Minion", "minion", PERSONAGENS, `Minion de macacão azul. ${montada}`, true],
  ["Patrick Estrela", "patrick", PERSONAGENS, `Patrick de bermuda roxa e verde. ${montada}`, true],
  ["Escudo do Botafogo", "escudo-botafogo", ESCUDOS, `Escudo preto e branco com a estrela no centro. ${montada} Tem uma alcinha de contas para pendurar.`, true],
  ["Escudo do Flamengo", "escudo-flamengo", ESCUDOS, `Escudo do Flamengo feito sob encomenda. ${montada}`, false],
  ["Escudo do Palmeiras", "escudo-palmeiras", ESCUDOS, `Escudo do Palmeiras feito sob encomenda. ${montada}`, false],
  ["Escudo do Vasco", "escudo-vasco", ESCUDOS, `Escudo do Vasco feito sob encomenda. ${montada}`, false],
];

export default async function aplicar(tx) {
  let criados = 0;
  for (const [i, [nome, slug, [cat, catSlug], descricao, foto]] of PRODUTOS.entries()) {
    const [ja] = await tx`select 1 from produtos where slug = ${slug}`;
    if (ja) continue;
    const [c] = await tx`insert into categorias (nome, slug, posicao) values (${cat}, ${catSlug}, (select coalesce(max(posicao), -1) + 1 from categorias))
      on conflict (slug) do update set nome = categorias.nome returning id`;
    const [p] = await tx`insert into produtos (nome, slug, descricao, categoria_id, ativo, destaque, criado_em)
      values (${nome}, ${slug}, ${descricao}, ${c.id}, true, ${foto}, now() - ${i} * interval '1 second') returning id`;
    await tx`insert into opcoes (produto_id, preco, estoque) values (${p.id}, ${PRECO}, null)`;
    if (foto) {
      const ler = (t) => readFile(new URL(`fotos/${slug}-${t}.webp`, import.meta.url));
      await tx`insert into imagens (produto_id, alt, grande, pequena) values (${p.id}, ${`${nome} em hama beads`}, ${await ler("g")}, ${await ler("p")})`;
    }
    criados++;
  }
  console.log(`Produtos cadastrados: ${criados}`);
}
