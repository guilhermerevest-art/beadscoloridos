// Imagens ilustrativas dos escudos ainda sem foto. Não mexe em produto que já tenha foto.
import { readFile } from "node:fs/promises";

const NOTA = " A imagem é ilustrativa: o desenho final pode variar.";

export default async function aplicar(tx) {
  let n = 0;
  for (const slug of ["escudo-flamengo", "escudo-palmeiras", "escudo-vasco"]) {
    const [p] = await tx`select id, nome from produtos where slug = ${slug} and not exists (select 1 from imagens where produto_id = produtos.id)`;
    if (!p) continue;
    const ler = (t) => readFile(new URL(`fotos/${slug}-${t}.webp`, import.meta.url));
    await tx`insert into imagens (produto_id, alt, grande, pequena) values (${p.id}, ${`${p.nome} em hama beads, imagem ilustrativa`}, ${await ler("g")}, ${await ler("p")})`;
    await tx`update produtos set descricao = descricao || ${NOTA}, atualizado_em = now() where id = ${p.id}`;
    n++;
  }
  console.log(`Imagens colocadas: ${n}`);
}
