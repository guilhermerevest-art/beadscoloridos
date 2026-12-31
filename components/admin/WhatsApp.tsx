"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { acaoAvisos, acaoServidor, acaoTestar, conectar, desconectar, verSituacao } from "@/app/admin/(painel)/whatsapp/actions";
import type { configSemSegredo } from "@/lib/config";
import type { Convite, Situacao } from "@/lib/evolution";
import { formatarTelefone } from "@/lib/texto";
import { Confirmar } from "./Confirmar";
import { Copiar } from "./Copiar";
import { Campo, Enviar, Marcar, Retorno, useFormulario } from "./form";

type C = ReturnType<typeof configSemSegredo>;
type Modo = "codigo" | "qr";

export function Conexao({ numeroLoja }: { numeroLoja: string }) {
  const [situacao, setSituacao] = useState<Situacao | null>(null);
  const [erro, setErro] = useState("");
  const [modo, setModo] = useState<Modo | null>(null);
  const [convite, setConvite] = useState<Convite | null>(null);
  const [numero, setNumero] = useState(numeroLoja ? formatarTelefone(numeroLoja) : "");
  const [ocupado, setOcupado] = useState(false);
  const [cansou, setCansou] = useState(false);
  const router = useRouter();
  const vez = useRef(0);

  const ver = useCallback(async () => {
    try { const r = await verSituacao(); setSituacao(r.situacao); setErro(r.erro ?? ""); return r.situacao; }
    catch { setErro("Não foi possível verificar a conexão. Confira sua internet."); return null; }
  }, []);
  useEffect(() => { void ver(); }, [ver]);

  const pedir = useCallback(async (m: Modo, novo: boolean) => {
    const minha = ++vez.current;
    if (novo) { setModo(m); setConvite(null); setCansou(false); setOcupado(true); }
    setErro("");
    let r: Convite;
    try { r = await conectar(m === "codigo" ? numero : null, novo); } catch { r = { erro: "Não foi possível conectar. Confira sua internet e tente de novo." }; }
    if (minha !== vez.current) return;
    setOcupado(false);
    if (r.conectado) { setSituacao("conectado"); setModo(null); router.refresh(); }
    else if (r.erro) { setErro(r.erro); if (novo) setModo(null); }
    else if (!r.aguarde) setConvite(r);
  }, [numero, router]);

  // Com o convite aberto: confere a conexão a cada 4 s e renova o QR ou código a cada 20 s, por até 5 minutos.
  useEffect(() => {
    if (!modo || ocupado || cansou || situacao === "conectado") return;
    let n = 0, vivo = true, t: ReturnType<typeof setTimeout>;
    const passo = async () => {
      if (!vivo) return;
      if (!document.hidden || modo === "codigo") {
        n++;
        const s = await ver();
        if (!vivo) return;
        if (s === "conectado") { vez.current++; setModo(null); setConvite(null); router.refresh(); return; }
        if (n >= 75) { setCansou(true); return; }
        if (n % 5 === 0 || !convite) await pedir(modo, false);
      }
      if (vivo) t = setTimeout(passo, 4000);
    };
    t = setTimeout(passo, 4000);
    return () => { vivo = false; clearTimeout(t); };
  }, [modo, ocupado, cansou, situacao, convite, ver, pedir, router]);

  const parar = () => { vez.current++; setModo(null); setConvite(null); setOcupado(false); };

  return (
    <section className="secao-config pilha" aria-labelledby="t-conexao">
      <div className="linha entre">
        <h2 id="t-conexao">Conexão</h2>
        <span role="status" className={`etiqueta ${situacao === "conectado" ? "ok" : situacao ? "atencao" : ""}`}>
          {situacao === null ? (erro ? "Sem resposta" : "Verificando…") : situacao === "conectado" ? "Conectado" : "Desconectado"}
        </span>
      </div>
      {erro && <p className="aviso mal" role="alert">{erro}</p>}

      {situacao === "conectado" ? (
        <>
          <p className="aviso ok">O WhatsApp está conectado e os avisos dos pedidos já podem ser enviados.</p>
          <Confirmar botao="Desconectar">
            <p>Os avisos param até você conectar de novo. A loja continua funcionando.</p>
            <button type="button" className="btn perigo menor" onClick={async () => {
              try { const e = await desconectar(); if (e) setErro(e); else { setSituacao("desconectado"); router.refresh(); } } catch { setErro("Não foi possível desconectar. Tente de novo."); }
            }}>Sim, desconectar</button>
          </Confirmar>
        </>
      ) : modo === null ? (
        <div className="pilha" style={{ gap: 26 }}>
          <div className="pilha">
            <p>Toque no botão, espere o QR Code aparecer e leia com o celular do WhatsApp da loja. O resto é automático.</p>
            <button type="button" className="btn" onClick={() => pedir("qr", true)}>Conectar WhatsApp</button>
          </div>
          <details>
            <summary>O WhatsApp está neste mesmo celular?</summary>
            <div className="pilha" style={{ marginTop: 14 }}>
              <p>Como não dá para ler o QR Code da própria tela, você recebe um código de 8 letras e números para digitar no WhatsApp.</p>
              <Campo rotulo="Número do WhatsApp com DDD" type="tel" inputMode="tel" autoComplete="tel-national" value={numero} onChange={(e) => setNumero(e.target.value)} maxLength={20} />
              <button type="button" className="btn claro" onClick={() => pedir("codigo", true)}>Receber código</button>
            </div>
          </details>
        </div>
      ) : (
        <div className="pilha">
          {cansou ? (
            <div className="aviso atencao pilha"><p>O tempo para conectar terminou.</p><button type="button" className="btn menor" onClick={() => pedir(modo, true)}>Tentar de novo</button></div>
          ) : (
            <>
              <div aria-live="polite" className="convite">
                {!convite ? <p>{modo === "qr" ? "Preparando o QR Code…" : "Preparando o código…"} Pode levar alguns segundos.</p>
                  : modo === "qr" ? <img src={convite.qr} alt="QR Code para conectar o WhatsApp" width={260} height={260} />
                  : <><strong className="codigo-par" aria-label={convite.codigo!.split("").join(" ")}>{convite.codigo!.slice(0, 4)}-{convite.codigo!.slice(4)}</strong><Copiar texto={convite.codigo!}>Copiar código</Copiar></>}
              </div>
              {convite && (
                <ol className="como">
                  <li>Abra o WhatsApp no celular.</li>
                  <li>Toque no menu (três pontos ou Configurações) e em <strong>Dispositivos conectados</strong>.</li>
                  <li>Toque em <strong>Conectar dispositivo</strong>.</li>
                  {modo === "qr" ? <li>Aponte a câmera para este QR Code.</li> : <li>Toque em <strong>Conectar com número de telefone</strong> e digite o código acima.</li>}
                </ol>
              )}
              {convite && <p className="suave pequeno">Esta tela avisa sozinha quando conectar. {modo === "qr" ? "O QR Code se renova de tempos em tempos." : "Se o código mudar, use o mais novo."}</p>}
            </>
          )}
          <button type="button" className="btn claro menor" onClick={parar}>Voltar</button>
        </div>
      )}
    </section>
  );
}

export function Avisos({ c }: { c: C }) {
  const { estado, pendente, form, erro } = useFormulario(acaoAvisos);
  const teste = useFormulario(acaoTestar);
  return (
    <section className="secao-config pilha" aria-labelledby="t-avisos">
      <h2 id="t-avisos">Avisos</h2>
      <form {...form} className="pilha">
        <div>
          <Marcar rotulo="Avisar a loja" dica="Quando chega um pedido ou o cliente diz que pagou" name="avisarLoja" defaultChecked={c.avisarLoja} />
          <Marcar rotulo="Avisar o cliente" dica="Quando o pedido é recebido, pago, produzido e enviado" name="avisarCliente" defaultChecked={c.avisarCliente} />
        </div>
        <Campo rotulo="Número que recebe os avisos da loja" dica={<>Em branco, vai para o WhatsApp da loja{c.whatsapp && `, ${formatarTelefone(c.whatsapp)}`}. Se for o mesmo número que está conectado, a mensagem chega na conversa com você mesmo e o celular pode não tocar. Para ouvir o aviso, use outro número.</>}
          name="avisosPara" type="tel" inputMode="tel" defaultValue={c.avisosPara && formatarTelefone(c.avisosPara)} maxLength={20} erro={erro("avisosPara")} />
        <Retorno estado={estado} />
        <div><Enviar pendente={pendente}>Salvar avisos</Enviar></div>
      </form>
      <form {...teste.form} className="pilha">
        <Retorno estado={teste.estado} />
        <div><Enviar pendente={teste.pendente} enviando="Enviando..." className="btn claro">Enviar mensagem de teste</Enviar></div>
      </form>
    </section>
  );
}

export function Servidor({ c, aberto }: { c: C; aberto: boolean }) {
  const router = useRouter();
  const { estado, pendente, form, erro } = useFormulario(acaoServidor, (f) => {
    const chave = f.elements.namedItem("evolutionChave");
    if (chave instanceof HTMLInputElement) chave.value = "";
    router.refresh();
  });
  return (
    <details className="secao-config" open={aberto}>
      <summary>Servidor da Evolution API</summary>
      <form {...form} className="pilha" style={{ marginTop: 14 }}>
        <p className="suave">Preencha uma vez só. Depois de salvar, a loja cria a instância e mostra o QR Code para conectar.</p>
        <Campo rotulo="Endereço" placeholder="https://api.seusite.com.br" name="evolutionUrl" type="url" inputMode="url" defaultValue={c.evolutionUrl} maxLength={300} autoCapitalize="none" spellCheck={false} erro={erro("evolutionUrl")} />
        <Campo rotulo="Chave da API (global)" dica={c.temEvolutionChave ? "Já existe uma chave guardada. Deixe em branco para manter." : "É a AUTHENTICATION_API_KEY do servidor. Fica guardada e não aparece mais na tela."} name="evolutionChave" type="password" autoComplete="new-password" maxLength={300} erro={erro("evolutionChave")} />
        <details open={!!erro("evolutionInstancia") || undefined}>
          <summary>Já tenho uma instância criada</summary>
          <div style={{ marginTop: 14 }}>
            <Campo rotulo="Nome da instância" dica="Só preencha para usar uma instância que já existe." name="evolutionInstancia" defaultValue={c.evolutionInstancia} maxLength={60} autoCapitalize="none" spellCheck={false} erro={erro("evolutionInstancia")} />
          </div>
        </details>
        <Retorno estado={estado} />
        <div><Enviar pendente={pendente}>Salvar servidor</Enviar></div>
      </form>
    </details>
  );
}
