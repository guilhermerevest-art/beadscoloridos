// Passarinho, à pronta entrega com 3 unidades. O beija-flor sai da vitrine (fica como rascunho no painel), a pedido do Guilherme.
import { readFile } from "node:fs/promises";

export default async function aplicar(tx) {
  await tx`update produtos set ativo = false, atualizado_em = now() where slug = 'beija-flor'`;
  const nome = "Passarinho", slug = "passarinho";
  const [ja] = await tx`select 1 from produtos where slug = ${slug}`;
  if (ja) return;
  const [c] = await tx`insert into categorias (nome, slug, posicao) values ('Animais', 'animais', (select coalesce(max(posicao), -1) + 1 from categorias))
    on conflict (slug) do update set nome = categorias.nome returning id`;
  const [p] = await tx`insert into produtos (nome, slug, descricao, categoria_id, ativo, prazo_dias)
    values (${nome}, ${slug}, 'Passarinho azul de barriga amarela, asa verde-água e topete. Peça montada à mão com hama beads, conta por conta. A imagem é ilustrativa: o desenho final pode variar.', ${c.id}, true, 0) returning id`;
  await tx`insert into opcoes (produto_id, preco, estoque) values (${p.id}, 990, 3)`;
  const ler = (t) => readFile(new URL(`fotos/${slug}-${t}.webp`, import.meta.url));
  await tx`insert into imagens (produto_id, alt, grande, pequena) values (${p.id}, ${`${nome} em hama beads, imagem ilustrativa`}, ${await ler("g")}, ${await ler("p")})`;
  console.log("Produto cadastrado:", nome);
}
