import "server-only";
import sharp from "sharp";
import { db } from "./db";
import { svgDesenho, type Desenho } from "./desenhos";
import { guardarFoto } from "./fotos";
import { paraSlug } from "./texto";

type Ex = { nome: string; cat: string; desenho: Desenho; fundo: string; desc: string; medidas: string; pers?: boolean; opcoes: [string, number, number | null][] };
const EXEMPLOS: Ex[] = [
  { nome: "Quadro tucano", cat: "Quadros", desenho: "tucano", fundo: "#ffe1ee", desc: "Tucano montado conta por conta e fixado em moldura, pronto para pendurar.", medidas: "Cerca de 14 x 14 cm", opcoes: [["Sem moldura", 5990, null], ["Com moldura", 8990, null]] },
  { nome: "Chaveiro coração", cat: "Chaveiros", desenho: "coracao", fundo: "#fff4c9", desc: "Coração com argola de metal. Leve e resistente para o dia a dia.", medidas: "Cerca de 5 x 5 cm", pers: true, opcoes: [["", 1490, 12]] },
  { nome: "Ímã melancia", cat: "Ímãs", desenho: "melancia", fundo: "#d9f4ef", desc: "Fatia de melancia com ímã forte atrás, para geladeira ou mural.", medidas: "Cerca de 6 x 4 cm", opcoes: [["", 1290, 15]] },
  { nome: "Enfeite cacto", cat: "Enfeites", desenho: "cacto", fundo: "#ffe1ee", desc: "Cacto com base de apoio. Não precisa de água.", medidas: "Cerca de 6 x 7 cm", opcoes: [["", 2490, 6]] },
  { nome: "Ímã estrela feliz", cat: "Ímãs", desenho: "estrela", fundo: "#dfeaff", desc: "Estrela sorridente com ímã atrás.", medidas: "Cerca de 5 x 5 cm", opcoes: [["", 1290, 10]] },
  { nome: "Chaveiro arco-íris", cat: "Chaveiros", desenho: "arcoiris", fundo: "#d9f4ef", desc: "Arco-íris com nuvens e argola de metal.", medidas: "Cerca de 6 x 4 cm", pers: true, opcoes: [["", 1690, 8]] },
];

/** Cria produtos de exemplo como rascunho: só aparecem na loja quando forem ativados. */
export async function criarExemplos(): Promise<void> {
  const sql = db();
  for (const [n, e] of EXEMPLOS.entries()) {
    const slug = paraSlug(e.nome);
    const [ja] = await sql`select 1 from produtos where slug = ${slug}`;
    if (ja) continue;
    const id = await sql.begin(async (tx) => {
      const [c] = await tx`insert into categorias (nome, slug, posicao) values (${e.cat}, ${paraSlug(e.cat)}, ${n})
        on conflict (slug) do update set nome = categorias.nome returning id`;
      const [p] = await tx`insert into produtos (nome, slug, descricao, medidas, categoria_id, personalizavel, destaque, prazo_dias)
        values (${e.nome}, ${slug}, ${e.desc}, ${e.medidas}, ${c!.id}, ${!!e.pers}, true, 3) returning id`;
      for (const [i, [nome, preco, estoque]] of e.opcoes.entries())
        await tx`insert into opcoes (produto_id, nome, preco, estoque, posicao) values (${p!.id}, ${nome}, ${preco}, ${estoque}, ${i})`;
      return p!.id as string;
    });
    const png = await sharp(Buffer.from(svgDesenho(e.desenho, { fundo: e.fundo, pino: "#00000018", margem: 2 })), { density: 72 }).resize(1200, 1200).png().toBuffer();
    await guardarFoto(id, png, `${e.nome} em hama beads`);
  }
}
