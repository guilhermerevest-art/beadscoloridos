// Peças fotografadas em 31/12: quatro produtos novos e a foto real no escudo do Vasco, que já existia (o molde segue na capa).
import { readFile } from "node:fs/promises";

const montada = "Peça montada à mão com hama beads, conta por conta.";
const alca = "Tem uma alcinha de contas para pendurar.";
const PRODUTOS = [
  ["Pokébola", "pokebola", ["Games", "games"], `Pokébola em vermelho, preto e branco. ${montada} ${alca}`],
  ["Mickey", "mickey", ["Personagens", "personagens"], `Mickey de short vermelho e sapatos amarelos. ${montada}`],
  ["Coruja", "coruja", ["Animais", "animais"], `Coruja azul de olhinhos fechados. ${montada}`],
  ["Girassol", "girassol", ["Enfeites", "enfeites"], `Girassol em amarelo e laranja, com miolo marrom e folhas verdes. ${montada} ${alca}`],
];
const ler = (f, t) => readFile(new URL(`fotos/${f}-${t}.webp`, import.meta.url));

export default async function aplicar(tx) {
  let n = 0;
  for (const [i, [nome, slug, [cat, catSlug], descricao]] of PRODUTOS.entries()) {
    let [p] = await tx`select id from produtos where slug = ${slug}`;
    if (!p) {
      const [c] = await tx`insert into categorias (nome, slug, posicao) values (${cat}, ${catSlug}, (select coalesce(max(posicao), -1) + 1 from categorias))
        on conflict (slug) do update set nome = categorias.nome returning id`;
      [p] = await tx`insert into produtos (nome, slug, descricao, categoria_id, ativo, prazo_dias, criado_em)
        values (${nome}, ${slug}, ${descricao}, ${c.id}, true, 0, now() - ${i} * interval '1 second') returning id`;
      await tx`insert into opcoes (produto_id, preco, estoque) values (${p.id}, 990, 3)`;
      n++;
    }
    await foto(tx, p.id, `${nome} em hama beads`, slug);
  }
  const [v] = await tx`select id from produtos where slug = 'escudo-vasco'`;
  if (v) await foto(tx, v.id, "Escudo do Vasco em hama beads, foto da peça", "escudo-vasco-foto");
  console.log(`Produtos cadastrados: ${n}. Foto do Vasco: ${v ? "colocada" : "produto não encontrado"}`);
}

async function foto(tx, id, alt, arquivo) {
  await tx`insert into imagens (produto_id, alt, posicao, grande, pequena)
    values (${id}, ${alt}, (select coalesce(max(posicao), -1) + 1 from imagens where produto_id = ${id}), ${await ler(arquivo, "g")}, ${await ler(arquivo, "p")})`;
}
