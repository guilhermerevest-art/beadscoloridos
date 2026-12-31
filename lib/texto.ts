export function paraSlug(t: string): string {
  return t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70) || "item";
}
export function formatarTelefone(t: string): string {
  const d = t.replace(/\D/g, "");
  return d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : d.length === 10 ? `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}` : t;
}
export function linkWhats(telefone: string, mensagem: string): string {
  return `https://wa.me/55${telefone.replace(/\D/g, "")}?text=${encodeURIComponent(mensagem)}`;
}
const fuso = "America/Sao_Paulo";
export const dataHora = (d: Date | string) =>
  new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: fuso }).format(new Date(d));
export const dataCurta = (d: Date | string) => new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeZone: fuso }).format(new Date(d));
