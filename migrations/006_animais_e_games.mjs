// Animais, dinossauro e controle, sob encomenda, com desenhos próprios. Pula o que já existir com o mesmo endereço.
// Sonic e Hello Kitty entram como rascunho, sem imagem: aparecem na loja quando receberem foto e forem ativados no painel.
import { readFile } from "node:fs/promises";

const PRECO = 990;
const ANIMAIS = ["Animais", "animais"], GAMES = ["Games", "games"], PERSONAGENS = ["Personagens", "personagens"];
const montada = "Peça montada à mão com hama beads, conta por conta.";
const NOTA = "A imagem é ilustrativa: o desenho final pode variar.";
const PRODUTOS = [
  ["Cabeça de rato", "cabeca-de-rato", ANIMAIS, "Ratinho cinza de orelhas grandes e dentinhos à mostra.", true],
  ["Cabeça de sapo", "cabeca-de-sapo", ANIMAIS, "Sapo verde de olhos saltados e sorriso largo.", true],
  ["Cabeça de tigre", "cabeca-de-tigre", ANIMAIS, "Tigre laranja com listras pretas.", true],
  ["Cabeça de porco", "cabeca-de-porco", ANIMAIS, "Porquinho rosa de focinho redondo.", true],
  ["Cabeça de macaco", "cabeca-de-macaco", ANIMAIS, "Macaquinho marrom sorridente.", true],
  ["Cabeça de gato", "cabeca-de-gato", ANIMAIS, "Gato caramelo e branco de olhos verdes.", true],
  ["Cabeça de cachorro", "cabeca-de-cachorro", ANIMAIS, "Cachorro caramelo de orelhas caídas e língua de fora.", true],
  ["Cabeça de vaca", "cabeca-de-vaca", ANIMAIS, "Vaquinha malhada de focinho rosa.", true],
  ["Dinossauro", "dinossauro", ANIMAIS, "Dinossauro verde de barriga amarela e placas laranja.", true],
  ["Controle de videogame", "controle-de-videogame", GAMES, "Controle roxo com botões coloridos.", true],
  ["Sonic", "sonic", PERSONAGENS, "Sonic feito sob encomenda.", false],
  ["Hello Kitty", "hello-kitty", PERSONAGENS, "Hello Kitty feita sob encomenda.", false],
];

export default async function aplicar(tx) {
  let criados = 0;
  for (const [i, [nome, slug, [cat, catSlug], texto, pronto]] of PRODUTOS.entries()) {
    const [ja] = await tx`select 1 from produtos where slug = ${slug}`;
    if (ja) continue;
    const [c] = await tx`insert into categorias (nome, slug, posicao) values (${cat}, ${catSlug}, (select coalesce(max(posicao), -1) + 1 from categorias))
      on conflict (slug) do update set nome = categorias.nome returning id`;
    const [p] = await tx`insert into produtos (nome, slug, descricao, categoria_id, ativo, criado_em)
      values (${nome}, ${slug}, ${pronto ? `${texto} ${montada} ${NOTA}` : `${texto} ${montada}`}, ${c.id}, ${pronto}, now() - ${i} * interval '1 second') returning id`;
    await tx`insert into opcoes (produto_id, preco, estoque) values (${p.id}, ${PRECO}, null)`;
    if (pronto) {
      const ler = (t) => readFile(new URL(`fotos/${slug}-${t}.webp`, import.meta.url));
      await tx`insert into imagens (produto_id, alt, grande, pequena) values (${p.id}, ${`${nome} em hama beads, imagem ilustrativa`}, ${await ler("g")}, ${await ler("p")})`;
    }
    criados++;
  }
  console.log(`Produtos cadastrados: ${criados}`);
}
