"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigirAdmin } from "@/lib/auth";
import { lerConfig, salvarConfig, whatsappPronto, type Config } from "@/lib/config";
import { desconectarWhats, enviarWhats, pedirConvite, situacaoWhats, testarServidor, type Convite, type EstadoConexao } from "@/lib/evolution";
import { errosDe, type Estado } from "../../_lib/form";

/** Só o endereço da API: sem usuário, sem parâmetros e sem o "/manager" que aparece no navegador. */
function limparUrl(t: string): string | null {
  if (!t) return "";
  try {
    const u = new URL(/^[a-z]+:\/\//i.test(t) ? t : `https://${t}`);
    if (!/^https?:$/.test(u.protocol) || u.username || u.password) return null;
    return (u.origin + u.pathname).replace(/\/manager(\/.*)?$/, "").replace(/\/+$/, "");
  } catch {
    return null;
  }
}

const esquemaServidor = z.object({
  evolutionUrl: z.string().trim().max(300).transform((t, c) => {
    const u = limparUrl(t);
    if (!u) c.addIssue({ code: "custom", message: "Digite o endereço completo, por exemplo https://api.seusite.com.br" });
    return u ?? "";
  }),
  evolutionChave: z.string().trim().max(300),
  evolutionInstancia: z.string().trim().max(60).regex(/^[\w-]*$/, "Use só letras sem acento, números e hífen."),
});
export async function acaoServidor(_: Estado, f: FormData): Promise<Estado> {
  await exigirAdmin();
  const lido = esquemaServidor.safeParse(Object.fromEntries(f));
  if (!lido.success) return errosDe(lido.error);
  const { evolutionChave, evolutionUrl, evolutionInstancia } = lido.data;
  const atual = await lerConfig();
  // A chave guardada nunca vai para um endereço novo sem alguém digitá-la de novo.
  const mudouUrl = evolutionUrl !== (limparUrl(atual.evolutionUrl) ?? "");
  if (!evolutionChave && (mudouUrl || !atual.evolutionChave))
    return { erro: "Confira os campos destacados.", campos: { evolutionChave: atual.evolutionChave ? "Você mudou o endereço. Por segurança, digite a chave de novo." : "Digite a chave da API." } };
  const instancia = evolutionInstancia || (mudouUrl ? "" : atual.evolutionInstancia);
  const novo: Partial<Config> = { evolutionUrl, evolutionInstancia: instancia, ...(evolutionChave ? { evolutionChave } : {}) };
  if (mudouUrl || instancia !== atual.evolutionInstancia) Object.assign(novo, { whatsappConectado: false, evolutionCriada: false });
  const problema = await testarServidor({ ...atual, ...novo });
  if (problema) return { erro: "O servidor não foi salvo.", campos: { [problema.campo]: problema.erro } };
  await salvarConfig(novo);
  revalidatePath("/admin", "layout");
  return { ok: "Servidor salvo. Agora conecte o WhatsApp." };
}

const marcado = z.literal("on").optional().transform(Boolean);
const esquemaAvisos = z.object({
  avisarLoja: marcado, avisarCliente: marcado,
  avisosPara: z.string().max(30).transform((t) => t.replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "")).pipe(z.string().regex(/^(\d{10,11})?$/, "Digite o número com DDD, por exemplo (34) 99999-9999.")),
});
export async function acaoAvisos(_: Estado, f: FormData): Promise<Estado> {
  await exigirAdmin();
  const d = esquemaAvisos.safeParse(Object.fromEntries(f));
  if (!d.success) return errosDe(d.error);
  await salvarConfig(d.data);
  revalidatePath("/admin", "layout");
  return { ok: "Avisos salvos." };
}

export async function acaoTestar(_: Estado): Promise<Estado> {
  await exigirAdmin();
  const c = await lerConfig();
  const para = c.avisosPara || c.whatsapp;
  if (!whatsappPronto(c)) return { erro: "Conecte o WhatsApp antes de testar." };
  if (!para) return { erro: "Digite o número que recebe os avisos e salve antes de testar." };
  const erro = await enviarWhats(c, para, `Teste da ${c.nomeLoja}: os avisos dos pedidos vão chegar aqui.`);
  return erro ? { erro } : { ok: "Mensagem enviada. Confira no WhatsApp." };
}

export async function verSituacao(): Promise<EstadoConexao> {
  await exigirAdmin();
  return situacaoWhats();
}
/** novo = começar outra tentativa; falso = só renovar o QR ou código que está na tela. */
export async function conectar(numero: string | null, novo: boolean): Promise<Convite> {
  await exigirAdmin();
  if (numero !== null && (typeof numero !== "string" || !/^\d{10,11}$/.test(numero.replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, ""))))
    return { erro: "Digite o número do WhatsApp com DDD." };
  return pedirConvite(numero, novo === true);
}
export async function desconectar(): Promise<string | null> {
  await exigirAdmin();
  const erro = await desconectarWhats();
  revalidatePath("/admin", "layout");
  return erro;
}
