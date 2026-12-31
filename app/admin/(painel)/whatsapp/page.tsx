import type { Metadata } from "next";
import { exigirAdmin } from "@/lib/auth";
import { configSemSegredo, obterConfig } from "@/lib/config";
import { Avisos, Conexao, Servidor } from "@/components/admin/WhatsApp";

export const metadata: Metadata = { title: "WhatsApp" };
export const maxDuration = 60;

export default async function PaginaWhatsApp() {
  await exigirAdmin();
  const c = configSemSegredo(await obterConfig());
  const temServidor = !!c.evolutionUrl && c.temEvolutionChave;
  return (
    <div className="pilha folgada estreito config">
      <div className="pilha"><h1>WhatsApp</h1><p>Conecte o WhatsApp da loja para receber um aviso a cada pedido e manter o cliente informado.</p></div>
      {temServidor ? <><Conexao numeroLoja={c.whatsapp} /><Avisos c={c} /></> : null}
      <Servidor c={c} aberto={!temServidor} />
    </div>
  );
}
