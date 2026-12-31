import type { Metadata } from "next";
import QRCode from "qrcode";
import { exigirAdmin } from "@/lib/auth";
import { configSemSegredo, obterConfig, pixPronto } from "@/lib/config";
import { gerarPix, normalizarChave } from "@/lib/pix";
import { Copiar } from "@/components/admin/Copiar";
import { Entrega, Loja, Pix, Senha, Vendedor } from "@/components/admin/Configuracoes";

export const metadata: Metadata = { title: "Configurações" };

const SECOES = [["loja", "Loja"], ["vendedor", "Dados do vendedor"], ["pix", "Pix"], ["entrega", "Entrega"], ["senha", "Senha"]] as const;

export default async function Configuracoes() {
  await exigirAdmin();
  const config = await obterConfig();
  const c = configSemSegredo(config);
  const codigo = pixPronto(config) ? gerarPix({ chave: normalizarChave(config.pixTipo!, config.pixChave)!, nome: config.pixNome, cidade: config.pixCidade }) : null;
  const qr = codigo && (await QRCode.toDataURL(codigo, { margin: 2, width: 480, errorCorrectionLevel: "M" }));
  return (
    <div className="pilha folgada estreito config">
      <div className="pilha"><h1>Configurações</h1>
        <nav aria-label="Seções"><ul className="filtros">{SECOES.map(([id, nome]) => <li key={id}><a href={`#${id}`}>{nome}</a></li>)}</ul></nav>
      </div>
      <Loja c={c} />
      <Vendedor c={c} />
      <Pix c={c}>
        {codigo && qr && (
          <div className="previa pilha">
            <h3>Como o cliente recebe</h3>
            <p className="suave pequeno">Este é um exemplo sem valor. Aponte o aplicativo do banco e confira se aparece o seu nome. Em cada pedido o valor já vem preenchido.</p>
            <img src={qr} alt="QR Code do Pix da loja, sem valor" width={220} height={220} />
            <code>{codigo}</code>
            <Copiar texto={codigo}>Copiar código Pix</Copiar>
          </div>
        )}
      </Pix>
      <Entrega c={c} />
      <Senha />
    </div>
  );
}
