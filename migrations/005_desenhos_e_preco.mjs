// Desenho em contas como segunda imagem das peças fotografadas (a foto real segue na capa) e preço único de R$ 9,90.
import { readFile } from "node:fs/promises";

export default async function aplicar(tx) {
  let n = 0;
  for (const slug of ["stitch", "homem-aranha", "snoopy-com-girassol", "minion", "patrick", "escudo-botafogo"]) {
    const [p] = await tx`select id, nome, (select coalesce(max(posicao), -1) + 1 from imagens where produto_id = produtos.id) as posicao from produtos where slug = ${slug}`;
    if (!p) continue;
    const ler = (t) => readFile(new URL(`fotos/desenho-${slug}-${t}.webp`, import.meta.url));
    await tx`insert into imagens (produto_id, alt, posicao, grande, pequena) values (${p.id}, ${`${p.nome}, desenho ilustrativo em contas`}, ${p.posicao}, ${await ler("g")}, ${await ler("p")})`;
    n++;
  }
  console.log(`Desenhos colocados: ${n}`);

  // O preço antigo fica no log da publicação, para poder voltar atrás.
  const antes = await tx`select p.slug, o.nome, o.preco from opcoes o join produtos p on p.id = o.produto_id where o.preco <> 990 order by p.slug, o.posicao`;
  for (const o of antes) console.log(`Preço alterado: ${o.slug} ${o.nome} de ${o.preco} para 990 centavos`);
  await tx`update opcoes set preco = 990 where preco <> 990`;
}
