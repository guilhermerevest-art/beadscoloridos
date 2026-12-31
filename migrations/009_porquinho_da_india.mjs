// Carinha de porquinho-da-índia, à pronta entrega com 3 unidades. Pula se já existir.
import { readFile } from "node:fs/promises";

export default async function aplicar(tx) {
  const nome = "Cabeça de porquinho-da-índia", slug = "cabeca-de-porquinho-da-india";
  const [ja] = await tx`select 1 from produtos where slug = ${slug}`;
  if (ja) return;
  const [c] = await tx`insert into categorias (nome, slug, posicao) values ('Animais', 'animais', (select coalesce(max(posicao), -1) + 1 from categorias))
    on conflict (slug) do update set nome = categorias.nome returning id`;
  const [p] = await tx`insert into produtos (nome, slug, descricao, categoria_id, ativo, prazo_dias)
    values (${nome}, ${slug}, 'Porquinho-da-índia caramelo, marrom e branco, de focinho rosa. Peça montada à mão com hama beads, conta por conta. A imagem é ilustrativa: o desenho final pode variar.', ${c.id}, true, 0) returning id`;
  await tx`insert into opcoes (produto_id, preco, estoque) values (${p.id}, 990, 3)`;
  const ler = (t) => readFile(new URL(`fotos/${slug}-${t}.webp`, import.meta.url));
  await tx`insert into imagens (produto_id, alt, grande, pequena) values (${p.id}, ${`${nome} em hama beads, imagem ilustrativa`}, ${await ler("g")}, ${await ler("p")})`;
  console.log("Produto cadastrado:", nome);
}
