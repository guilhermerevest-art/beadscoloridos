"use client";
import { useRef, useState, useTransition } from "react";
import { acaoAltFoto, acaoEnviarFoto, acaoExcluirFoto, acaoMoverFoto } from "@/app/admin/(painel)/produtos/actions";
import type { Imagem } from "@/lib/catalogo";
import type { Estado } from "@/app/admin/_lib/form";
import { Confirmar } from "./Confirmar";
import { Campo, Enviar, Retorno, useFormulario } from "./form";

const LADO = 1600;
/** Diminui a foto no próprio celular antes de enviar: gasta menos internet e cabe no limite do servidor. */
async function reduzir(arquivo: File): Promise<Blob | null> {
  const url = URL.createObjectURL(arquivo);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const e = Math.min(1, LADO / Math.max(img.naturalWidth, img.naturalHeight));
    const tela = document.createElement("canvas");
    tela.width = Math.max(1, Math.round(img.naturalWidth * e));
    tela.height = Math.max(1, Math.round(img.naturalHeight * e));
    const c = tela.getContext("2d");
    if (!c) return null;
    c.fillStyle = "#fff"; // PNG transparente vira fundo branco, não preto
    c.fillRect(0, 0, tela.width, tela.height);
    c.drawImage(img, 0, 0, tela.width, tela.height);
    for (const q of [0.88, 0.7, 0.5]) {
      const b = await new Promise<Blob | null>((ok) => tela.toBlob(ok, "image/jpeg", q));
      if (b && b.size < 3_500_000) return b;
    }
    return null;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function FotosProduto({ produtoId, imagens, maximo }: { produtoId: string; imagens: Imagem[]; maximo: number }) {
  const [andamento, setAndamento] = useState("");
  const [erros, setErros] = useState<string[]>([]);
  const [ocupado, iniciar] = useTransition();
  const entrada = useRef<HTMLInputElement>(null);
  const cheio = imagens.length >= maximo;

  function enviar(arquivos: File[]) {
    setErros([]);
    iniciar(async () => {
      const falhas: string[] = [];
      const vagas = maximo - imagens.length;
      if (arquivos.length > vagas) falhas.push(`Cada produto pode ter até ${maximo} fotos. Enviamos só ${vagas === 1 ? "a primeira" : `as ${vagas} primeiras`}.`);
      const lote = arquivos.slice(0, vagas);
      let certas = 0;
      for (const [i, a] of lote.entries()) {
        setAndamento(`Enviando foto ${i + 1} de ${lote.length}...`);
        const b = await reduzir(a);
        if (!b) { falhas.push(`${a.name}: não foi possível ler essa foto. Tente em JPG ou PNG.`); continue; }
        const f = new FormData();
        f.set("foto", b, "foto.jpg");
        try {
          const r = await acaoEnviarFoto(produtoId, f);
          if (r.erro) falhas.push(`${a.name}: ${r.erro}`); else certas++;
        } catch {
          falhas.push(`${a.name}: a internet falhou no envio. Tente de novo.`);
        }
      }
      setErros(falhas);
      setAndamento(certas ? (certas === 1 ? "1 foto enviada." : `${certas} fotos enviadas.`) : "");
      if (entrada.current) entrada.current.value = "";
    });
  }
  const agir = (acao: () => Promise<Estado>) => {
    setErros([]); setAndamento("");
    iniciar(async () => {
      try { const r = await acao(); if (r.erro) setErros([r.erro]); else setAndamento(r.ok ?? ""); }
      catch { setErros(["Não foi possível salvar. Confira sua internet e tente de novo."]); }
    });
  };

  return (
    <section className="pilha" aria-labelledby="t-fotos">
      <div className="pilha curta"><h2 id="t-fotos">Fotos</h2><p className="suave">A primeira foto é a capa. Você pode ter até {maximo}. Luz do dia e fundo claro ajudam a vender.</p></div>
      {imagens.length > 0 && (
        <ul className="fotos">
          {imagens.map((img, i) => (
            <li key={img.id} className="pilha">
              <div className="foto"><img src={`/img/${img.id}/p`} alt={img.alt || `Foto ${i + 1}`} />{i === 0 && <span className="etiqueta ok">Capa</span>}</div>
              <div className="pilha">
                <div className="linha">
                  <button type="button" className="btn claro menor" disabled={ocupado || i === 0} onClick={() => agir(() => acaoMoverFoto(img.id, -1))} aria-label={`Mover foto ${i + 1} para antes`}>Antes</button>
                  <button type="button" className="btn claro menor" disabled={ocupado || i === imagens.length - 1} onClick={() => agir(() => acaoMoverFoto(img.id, 1))} aria-label={`Mover foto ${i + 1} para depois`}>Depois</button>
                  <Confirmar botao="Excluir" rotuloAcessivel={`Excluir foto ${i + 1}`}>
                    <p><b>Excluir esta foto?</b></p>
                    <button type="button" className="btn perigo menor" disabled={ocupado} onClick={() => agir(() => acaoExcluirFoto(img.id))}>Sim, excluir</button>
                  </Confirmar>
                </div>
                <AltFoto id={img.id} alt={img.alt} />
              </div>
            </li>
          ))}
        </ul>
      )}
      <div aria-live="polite" className="retorno">
        {erros.length > 0 && <div className="aviso mal">{erros.map((e, i) => <p key={i}>{e}</p>)}</div>}
        {andamento && <p className={ocupado ? "aviso" : "aviso ok"}>{andamento}</p>}
      </div>
      {cheio ? <p className="suave">Você chegou ao limite de {maximo} fotos. Exclua uma para colocar outra.</p> : (
        <div>
          <input ref={entrada} id="fotos" type="file" accept="image/*" multiple className="so-leitor" disabled={ocupado} onChange={(e) => { const a = [...(e.target.files ?? [])]; if (a.length) enviar(a); }} />
          <label htmlFor="fotos" className="btn claro" aria-disabled={ocupado}>{ocupado ? "Aguarde..." : "Adicionar fotos"}</label>
        </div>
      )}
    </section>
  );
}

function AltFoto({ id, alt }: { id: string; alt: string }) {
  const { estado, pendente, form, erro } = useFormulario(acaoAltFoto);
  return (
    <form {...form} className="pilha curta">
      <input type="hidden" name="id" value={id} />
      <Campo rotulo="O que aparece na foto" dica="Ajuda quem não enxerga e o Google." name="alt" defaultValue={alt} maxLength={160} erro={erro("alt")} />
      <Retorno estado={estado} />
      <div><Enviar pendente={pendente} className="btn claro menor">Salvar descrição</Enviar></div>
    </form>
  );
}
