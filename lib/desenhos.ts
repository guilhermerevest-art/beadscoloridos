/** Desenhos em grade: cada letra é uma conta de hama bead. */
export const CORES: Record<string, string> = {
  K: "#2a2230", W: "#ffffff", Y: "#ffd23f", O: "#ff8a1f", B: "#2f7be0", G: "#2f9e4f", L: "#8fd14f",
  N: "#8a5230", R: "#e0182d", P: "#ff8fbd", T: "#14b3a6", V: "#8b5cc7",
};
export const DESENHOS = {
  tucano: [
    "......KKKKK.........",
    ".....KKKKKKK........",
    "....KKKWWWKKOOOO....",
    "....KKWWBWWYOOOOOO..",
    "....KKWBKBWYOOOOOOO.",
    "....KKWWBWWYYOOOOOOK",
    "....KKWWWWWYYYYOOOKK",
    "....KKWWWWKKK...YYKK",
    "....KKWWWWKK.....KK.",
    "...KKKKWWKKK........",
    "...KKKKKKKKKK.......",
    "..KKKKKKKKKKK.......",
    "..KKKKKKKKKKK.......",
    "..KKKKKKKKKK........",
    "..KKKKKKKKK.........",
    ".KKKKRRRKK..........",
    "NNNNNNYNYNNNNNNNNNNN",
    "KKK.......GG..GGG...",
    "KK.......GGGG.GG....",
    "K.........GG........",
  ],
  coracao: ["..RR...RR..", ".RRRR.RRRR.", "RRPPRRRRRRR", "RRPRRRRRRRR", "RRRRRRRRRRR", ".RRRRRRRRR.", "..RRRRRRR..", "...RRRRR...", "....RRR....", ".....R....."],
  melancia: ["RRRRRRRRRRRRR", "RRKRRRKRRRKRR", "RRRRRRRRRRRRR", "WRRRKRRRKRRRW", "GWRRRRRRRRRWG", "GGWWRRRRRWWGG", ".GGGWWWWWGGG.", "...GGGGGGG..."],
  cacto: ["....PP.....", "....GG.....", "...GGGG..G.", "G..GLGG.GG.", "GG.GGGG.GG.", "GG.GGLGGGG.", ".GGGGGGGG..", "..GGLGG....", "...GGGG....", "..OOOOOO...", "..OOOOOO...", "...OOOO....", "...OOOO...."],
  estrela: [".....Y.....", ".....Y.....", "....YYY....", "....YYY....", "YYYYYYYYYYY", ".YYKYYYKYY.", "..YYYYYYY..", "..YYPPPYY..", ".YYYYYYYYY.", ".YYYY.YYYY.", "YYY.....YYY"],
  arcoiris: ["....RRRRR....", "..RROOOOORR..", ".ROOYYYYYOOR.", ".ROYYGGGYYOR.", "ROYGGBBBGGYOR", "ROYGBBVBBGYOR", "ROYGBV.VBGYOR", "WWWWW...WWWWW", "WWWWW...WWWWW"],
} as const;
export type Desenho = keyof typeof DESENHOS;

/** Desenha as contas como SVG, com os pinos da placa nos espaços vazios. */
export function svgDesenho(nome: Desenho, o: { fundo?: string; pino?: string; margem?: number } = {}): string {
  const linhas = DESENHOS[nome];
  const larg = Math.max(...linhas.map((l) => l.length));
  const m = o.margem ?? 1;
  const lado = Math.max(larg, linhas.length) + m * 2;
  const x0 = (lado - larg) / 2, y0 = (lado - linhas.length) / 2;
  const dx = x0 % 1, dy = y0 % 1;
  let s = "";
  for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) {
    const cx = x + dx, cy = y + dy;
    if (cx + 1 > lado || cy + 1 > lado) continue;
    const c = linhas[Math.round(cy - y0)]?.[Math.round(cx - x0)];
    const X = (cx + 0.5).toFixed(2), Y = (cy + 0.5).toFixed(2);
    if (!c || c === ".") { s += `<circle cx="${X}" cy="${Y}" r=".13" fill="${o.pino ?? "#ead9e3"}"/>`; continue; }
    const cor = CORES[c]!;
    s += `<circle cx="${(cx + 0.56).toFixed(2)}" cy="${(cy + 0.6).toFixed(2)}" r=".49" fill="#35102c" opacity=".16"/><circle cx="${X}" cy="${Y}" r=".485" fill="${cor}"${c === "W" ? ' stroke="#e3d3dc" stroke-width=".04"' : ""}/>`
      + `<path d="M${(cx + 0.17).toFixed(2)} ${(cy + 0.42).toFixed(2)}A.34 .34 0 0 1 ${(cx + 0.5).toFixed(2)} ${(cy + 0.16).toFixed(2)}" stroke="#fff" stroke-opacity=".5" stroke-width=".08" fill="none" stroke-linecap="round"/>`
      + `<circle cx="${X}" cy="${Y}" r=".19" fill="#1c0a18" opacity=".32"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${lado} ${lado}">${o.fundo ? `<rect width="${lado}" height="${lado}" fill="${o.fundo}"/>` : ""}${s}</svg>`;
}
