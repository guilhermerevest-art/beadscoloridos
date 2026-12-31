// Uma peça para cada letra, de A a Z, à pronta entrega com 3 unidades. Pula o que já existir.
// Entram com data anterior às outras peças, para não empurrar o resto da loja para baixo em "novidades".
import { readFile } from "node:fs/promises";

export default async function aplicar(tx) {
  const [c] = await tx`insert into categorias (nome, slug, posicao) values ('Letras', 'letras', (select coalesce(max(posicao), -1) + 1 from categorias))
    on conflict (slug) do update set nome = categorias.nome returning id`;
  const [{ base }] = await tx`select coalesce(min(criado_em), now()) as base from produtos`;
  let n = 0;
  for (const [i, letra] of [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].entries()) {
    const nome = `Letra ${letra}`, slug = `letra-${letra.toLowerCase()}`;
    const [ja] = await tx`select 1 from produtos where slug = ${slug}`;
    if (ja) continue;
    const [p] = await tx`insert into produtos (nome, slug, descricao, categoria_id, ativo, prazo_dias, criado_em)
      values (${nome}, ${slug}, ${`Letra ${letra} dentro de um quadrado, em preto e branco. Peça montada à mão com hama beads, conta por conta. A imagem é ilustrativa: o desenho final pode variar.`}, ${c.id}, true, 0, ${base}::timestamptz - ${i + 1} * interval '1 second') returning id`;
    await tx`insert into opcoes (produto_id, preco, estoque) values (${p.id}, 990, 3)`;
    const ler = (t) => readFile(new URL(`fotos/${slug}-${t}.webp`, import.meta.url));
    await tx`insert into imagens (produto_id, alt, grande, pequena) values (${p.id}, ${`${nome} em hama beads, imagem ilustrativa`}, ${await ler("g")}, ${await ler("p")})`;
    n++;
  }
  console.log(`Letras cadastradas: ${n}`);
}
