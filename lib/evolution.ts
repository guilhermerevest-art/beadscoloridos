import "server-only";
import { randomBytes } from "node:crypto";
import QRCode from "qrcode";
import { lerConfig, salvarConfig, type Config } from "./config";
import { paraSlug } from "./texto";

/** Conversa com a Evolution API v2. */
type Resposta = { ok: true; dados: Record<string, any> } | { ok: false; status: number; erro: string };

async function chamar(c: Config, metodo: "GET" | "POST" | "DELETE", caminho: string, corpo?: unknown): Promise<Resposta> {
  try {
    const r = await fetch(`${c.evolutionUrl.replace(/\/+$/, "")}${caminho}`, {
      method: metodo, redirect: "error", cache: "no-store", signal: AbortSignal.timeout(15_000),
      headers: { "content-type": "application/json", apikey: c.evolutionChave },
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
    const texto = (await r.text()).slice(0, 200_000);
    if (r.ok) { try { return { ok: true, dados: JSON.parse(texto || "{}") ?? {} }; } catch { return { ok: false, status: 502, erro: "O endereço respondeu, mas não parece ser uma Evolution API. Confira o endereço." }; } }
    const erro = r.status === 401 || (r.status === 403 && !/in use/i.test(texto)) ? "A Evolution API recusou a chave de acesso. Confira a chave."
      : r.status === 404 ? "Não encontramos a conexão na Evolution API. Confira o endereço ou conecte de novo."
      : /"exists"\s*:\s*false/.test(texto) ? "Esse número não tem WhatsApp."
      : /connection closed/i.test(texto) ? "O WhatsApp da loja está desconectado."
      : `A Evolution API respondeu com erro ${r.status}.`;
    return { ok: false, status: r.status === 403 && /in use/i.test(texto) ? 409 : r.status, erro };
  } catch (e) {
    return { ok: false, status: 0, erro: (e as Error).name === "TimeoutError" ? "A Evolution API demorou demais para responder." : "Não foi possível falar com a Evolution API. Confira se o endereço está certo e se o servidor está ligado." };
  }
}

/** Confere endereço e chave antes de salvar. */
export async function testarServidor(c: Config): Promise<{ campo: "evolutionUrl" | "evolutionChave"; erro: string } | null> {
  const r = await chamar(c, "GET", "/instance/fetchInstances");
  if (r.ok) return null;
  return r.status === 401 || r.status === 403 ? { campo: "evolutionChave", erro: r.erro } : { campo: "evolutionUrl", erro: r.status === 404 ? "Não achamos a Evolution API nesse endereço." : r.erro };
}

export const com55 = (t: string) => "55" + t.replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "");
const nome = (c: Config) => encodeURIComponent(c.evolutionInstancia);

/** Envia um texto. Devolve o erro, ou nulo se foi aceito. */
export async function enviarWhats(c: Config, telefone: string, texto: string): Promise<string | null> {
  const r = await chamar(c, "POST", `/message/sendText/${nome(c)}`, { number: com55(telefone), text: texto });
  return r.ok ? null : r.erro;
}

export type Situacao = "conectado" | "conectando" | "desconectado";
export type EstadoConexao = { situacao: Situacao; erro?: string };

/** Pergunta ao servidor e lembra o resultado, para a loja só enfileirar avisos quando houver conexão. */
export async function situacaoWhats(): Promise<EstadoConexao> {
  const c = await lerConfig();
  if (!c.evolutionUrl || !c.evolutionChave || !c.evolutionInstancia) return { situacao: "desconectado" };
  const r = await chamar(c, "GET", `/instance/connectionState/${nome(c)}`);
  if (!r.ok && r.status !== 404) return { situacao: "desconectado", erro: r.erro };
  const s = r.ok ? r.dados.instance?.state ?? r.dados.state : "close";
  const situacao: Situacao = s === "open" ? "conectado" : s === "connecting" ? "conectando" : "desconectado";
  // Uma reconexão rápida ("connecting") não desliga os avisos; a fila tenta de novo.
  if (situacao === "conectado" && !c.whatsappConectado) await salvarConfig({ whatsappConectado: true });
  if (situacao === "desconectado" && c.whatsappConectado) await salvarConfig({ whatsappConectado: false });
  return { situacao };
}

export type Convite = { conectado?: boolean; qr?: string; codigo?: string; aguarde?: boolean; erro?: string };

async function lerConvite(d: Record<string, any>, querCodigo: boolean): Promise<Convite> {
  const q = d.qrcode ?? d;
  if ((d.instance?.state ?? d.state) === "open") return { conectado: true };
  if (querCodigo) return typeof q.pairingCode === "string" && q.pairingCode ? { codigo: q.pairingCode.replace(/\W/g, "").slice(0, 8) } : { aguarde: true };
  // O QR é redesenhado aqui a partir do texto: nenhuma imagem vinda de fora chega à tela.
  return typeof q.code === "string" && q.code ? { qr: await QRCode.toDataURL(q.code, { margin: 2, width: 520, errorCorrectionLevel: "L" }) } : { aguarde: true };
}

/** Cria a instância se ainda não existir e pede o QR Code ou, com um número, o código para digitar no celular. */
export async function pedirConvite(numero: string | null, novo: boolean): Promise<Convite> {
  let c = await lerConfig();
  if (!c.evolutionUrl || !c.evolutionChave) return { erro: "Salve primeiro o endereço e a chave da Evolution API." };
  if (!c.evolutionInstancia) {
    await salvarConfig({ evolutionInstancia: `${paraSlug(c.nomeLoja).slice(0, 40)}-${randomBytes(3).toString("hex")}`, evolutionCriada: false });
    c = await lerConfig();
  }
  const estado = await chamar(c, "GET", `/instance/connectionState/${nome(c)}`);
  if (!estado.ok && estado.status !== 404) return { erro: estado.erro };
  let existe = estado.ok;
  const s = estado.ok ? estado.dados.instance?.state ?? estado.dados.state : "";
  if (s === "open") { await salvarConfig({ whatsappConectado: true }); return { conectado: true }; }
  // Uma tentativa já aberta ignora a troca entre QR e código. Se fomos nós que criamos a instância, recomeça do zero.
  if (existe && novo && s === "connecting" && c.evolutionCriada) {
    await chamar(c, "DELETE", `/instance/logout/${nome(c)}`);
    const apagou = await chamar(c, "DELETE", `/instance/delete/${nome(c)}`);
    if (apagou.ok) existe = false;
  }
  const n = numero ? com55(numero) : null;
  if (!existe) {
    const r = await chamar(c, "POST", "/instance/create", { instanceName: c.evolutionInstancia, integration: "WHATSAPP-BAILEYS", qrcode: true, groupsIgnore: true, ...(n ? { number: n } : {}) });
    if (r.ok) {
      await salvarConfig({ evolutionCriada: true });
      const convite = await lerConvite(r.dados, !!n);
      if (!convite.aguarde) return convite;
    } else if (r.status !== 409) return { erro: r.erro };
  }
  const r = await chamar(c, "GET", `/instance/connect/${nome(c)}${n ? `?number=${n}` : ""}`);
  return r.ok ? lerConvite(r.dados, !!n) : { erro: r.erro };
}

export async function desconectarWhats(): Promise<string | null> {
  const c = await lerConfig();
  const r = await chamar(c, "DELETE", `/instance/logout/${nome(c)}`);
  // 400 = já estava desconectado
  if (!r.ok && ![400, 404].includes(r.status)) return r.erro;
  await salvarConfig({ whatsappConectado: false });
  return null;
}
