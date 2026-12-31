/** Gera o "Pix copia e cola" (BR Code estático) conforme o manual do Banco Central. */
export type TipoPix = "cpf" | "cnpj" | "email" | "telefone" | "aleatoria";

function cpfValido(c: string): boolean {
  if (!/^\d{11}$/.test(c) || /^(\d)\1+$/.test(c)) return false;
  const dv = (n: number) => {
    let s = 0;
    for (let i = 0; i < n; i++) s += Number(c[i]) * (n + 1 - i);
    return ((s * 10) % 11) % 10;
  };
  return dv(9) === Number(c[9]) && dv(10) === Number(c[10]);
}

// Aceita também o CNPJ com letras, em vigor desde julho de 2026.
function cnpjValido(c: string): boolean {
  if (!/^[A-Z0-9]{12}\d{2}$/.test(c) || /^(.)\1+$/.test(c)) return false;
  const dv = (n: number) => {
    let s = 0;
    for (let i = n - 1, p = 2; i >= 0; i--, p = p === 9 ? 2 : p + 1) s += (c.charCodeAt(i) - 48) * p;
    const r = s % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return dv(12) === Number(c[12]) && dv(13) === Number(c[13]);
}

/** Devolve a chave no formato oficial, ou nulo se for inválida para o tipo escolhido. */
export function normalizarChave(tipo: TipoPix, bruta: string): string | null {
  const v = bruta.trim();
  switch (tipo) {
    case "cpf": {
      const c = v.replace(/[.\-\s]/g, "");
      return cpfValido(c) ? c : null;
    }
    case "cnpj": {
      const c = v.replace(/[.\-/\s]/g, "").toUpperCase();
      return cnpjValido(c) ? c : null;
    }
    case "email": {
      const c = v.toLowerCase();
      return c.length <= 77 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c) ? c : null;
    }
    case "telefone": {
      let c = v.replace(/\D/g, "");
      if (c.length === 13 && c.startsWith("55")) c = c.slice(2);
      return /^[1-9]{2}9\d{8}$/.test(c) ? `+55${c}` : null;
    }
    case "aleatoria": {
      const c = v.toLowerCase();
      return /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(c) ? c : null;
    }
  }
}

const campo = (id: string, valor: string) => id + String(valor.length).padStart(2, "0") + valor;

export function limparTexto(t: string, max: number): string {
  return t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9 ]/g, " ").replace(/\s+/g, " ").trim().slice(0, max).trim();
}

export function crc16(t: string): string {
  let c = 0xffff;
  for (let i = 0; i < t.length; i++) {
    c ^= t.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) c = (c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1) & 0xffff;
  }
  return c.toString(16).toUpperCase().padStart(4, "0");
}

export function gerarPix(d: { chave: string; nome: string; cidade: string; centavos?: number; txid?: string }): string {
  const corpo =
    campo("00", "01") +
    campo("26", campo("00", "br.gov.bcb.pix") + campo("01", d.chave)) +
    campo("52", "0000") +
    campo("53", "986") +
    (d.centavos ? campo("54", (d.centavos / 100).toFixed(2)) : "") +
    campo("58", "BR") +
    campo("59", limparTexto(d.nome, 25)) +
    campo("60", limparTexto(d.cidade, 15)) +
    campo("62", campo("05", (d.txid ?? "").replace(/[^A-Za-z0-9]/g, "").slice(0, 25) || "***")) +
    "6304";
  return corpo + crc16(corpo);
}
