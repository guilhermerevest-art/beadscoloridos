// Troca o desenho do passarinho por um mais realista, voando com a asa levantada.
import { readFile } from "node:fs/promises";

export default async function aplicar(tx) {
  const [p] = await tx`update produtos set atualizado_em = now(),
    descricao = 'Passarinho voando, de cabeça verde, asa azul, barriga rosa e cauda lilás. Peça montada à mão com hama beads, conta por conta. A imagem é ilustrativa: o desenho final pode variar.'
    where slug = 'passarinho' returning id`;
  if (!p) return;
  const alt = "Passarinho em hama beads, imagem ilustrativa";
  const ler = (t) => readFile(new URL(`fotos/passarinho-voando-${t}.webp`, import.meta.url));
  // Linha nova em vez de atualizar a antiga: o endereço da imagem muda e o cache não mostra o desenho velho.
  await tx`delete from imagens where produto_id = ${p.id} and alt = ${alt}`;
  await tx`insert into imagens (produto_id, alt, grande, pequena) values (${p.id}, ${alt}, ${await ler("g")}, ${await ler("p")})`;
  console.log("Desenho do passarinho trocado");
}
