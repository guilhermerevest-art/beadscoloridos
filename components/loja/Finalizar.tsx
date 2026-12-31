"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type InputHTMLAttributes } from "react";
import { fecharPedido } from "@/app/(loja)/acoes";
import { esvaziar } from "@/lib/carrinho";
import { reais } from "@/lib/dinheiro";
import { calcularFrete, UFS } from "@/lib/frete";
import { CarrinhoVazio, Falha } from "./Carrinho";
import { useCotacao } from "./usarCotacao";

const INICIAL = { nome: "", email: "", telefone: "", cep: "", rua: "", numero: "", complemento: "", bairro: "", cidade: "", uf: "", observacao: "" };
type Campos = typeof INICIAL;

export function Finalizar() {
  const { carrinho, cotacao, linhas, falhou, recarregar, subtotal, temProblema } = useCotacao();
  const [d, setD] = useState<Campos>(INICIAL);
  const [entrega, setEntrega] = useState<"envio" | "retirada">("envio");
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erro, setErro] = useState("");
  const [cepMsg, setCepMsg] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [feito, setFeito] = useState(false);
  const chave = useRef("");
  const form = useRef<HTMLFormElement>(null);
  const router = useRouter();

  const tipo = !cotacao ? entrega : !cotacao.envio ? "retirada" : !cotacao.retirada.ativa ? "envio" : entrega;
  const cep = d.cep.replace(/\D/g, "");

  // Preenche o endereço pelo CEP; se o serviço falhar, a pessoa digita.
  useEffect(() => {
    if (cep.length !== 8) { setCepMsg(""); return; }
    const parar = new AbortController();
    setCepMsg("Buscando o endereço…");
    fetch(`https://viacep.com.br/ws/${cep}/json/`, { signal: parar.signal }).then((r) => r.json()).then((r) => {
      if (r.erro) { setCepMsg("Não achamos esse CEP. Confira o número ou preencha o endereço."); return; }
      setCepMsg("");
      setD((a) => ({ ...a, rua: r.logradouro || a.rua, bairro: r.bairro || a.bairro, cidade: r.localidade || a.cidade, uf: r.uf || a.uf }));
    }).catch(() => { if (!parar.signal.aborted) setCepMsg("Preencha o endereço abaixo."); });
    return () => parar.abort();
  }, [cep]);

  useEffect(() => {
    if (Object.keys(erros).length) form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [erros]);

  if (feito) return <p role="status" style={{ marginTop: 26 }}>Pedido criado. Abrindo o pagamento…</p>;
  if (carrinho?.length === 0) return <CarrinhoVazio />;
  if (falhou) return <Falha recarregar={recarregar} />;
  if (!carrinho || !cotacao) return <p role="status" className="suave" style={{ marginTop: 26 }}>Carregando seu pedido…</p>;
  if (!cotacao.aberta) return <p className="aviso atencao" style={{ marginTop: 26 }}>A loja ainda não está recebendo pedidos. Seu carrinho fica guardado neste aparelho.</p>;
  if (temProblema) return <div className="aviso mal linha entre" role="alert" style={{ marginTop: 26 }}><span>Algumas peças mudaram de estoque.</span><Link className="btn menor" href="/carrinho">Revisar carrinho</Link></div>;

  const frete = tipo === "retirada" ? 0 : cep.length === 8 ? calcularFrete(cotacao.regras, cep, subtotal) : undefined;
  const total = subtotal + (frete ?? 0);

  const campo = (n: keyof Campos, rotulo: string, extra: InputHTMLAttributes<HTMLInputElement> & { dica?: string } = {}) => {
    const { dica, ...resto } = extra;
    return (
      <div className="campo">
        <label htmlFor={n}>{rotulo}</label>
        <input id={n} name={n} value={d[n]} onChange={(e) => setD((a) => ({ ...a, [n]: e.target.value }))} aria-invalid={!!erros[n]} aria-describedby={`${n}-info`} {...resto} />
        <span id={`${n}-info`} className={erros[n] ? "erro" : "dica"}>{erros[n] || dica}</span>
      </div>
    );
  };

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (enviando) return;
    setEnviando(true); setErro("");
    chave.current ||= crypto.randomUUID();
    try {
      const r = await fecharPedido({
        chaveEnvio: chave.current, totalEsperado: total, nome: d.nome, email: d.email, telefone: d.telefone, observacao: d.observacao, entrega: tipo,
        itens: carrinho!.map(({ opcaoId, quantidade, personalizacao }) => ({ opcaoId, quantidade, personalizacao })),
        endereco: tipo === "envio" ? { cep: d.cep, rua: d.rua, numero: d.numero, complemento: d.complemento, bairro: d.bairro, cidade: d.cidade, uf: d.uf } : null,
      });
      if (r.ok) { setFeito(true); esvaziar(); router.replace(`/pedido/${r.token}`); return; }
      setErros(r.campos ?? {}); setErro(r.erro);
      if (!r.campos) recarregar();
    } catch {
      setErro("Não conseguimos enviar o pedido. Confira sua internet e tente de novo: ele não será duplicado.");
    }
    setEnviando(false);
  }

  return (
    <form className="compra" ref={form} onSubmit={enviar} noValidate>
      <div className="formulario">
        <fieldset className="pilha">
          <legend>Seus dados</legend>
          {campo("nome", "Nome completo", { autoComplete: "name", maxLength: 120 })}
          <div className="grade2">
            {campo("telefone", "WhatsApp com DDD", { type: "tel", autoComplete: "tel-national", inputMode: "tel", dica: "Para avisar sobre o seu pedido." })}
            {campo("email", "E-mail", { type: "email", autoComplete: "email", dica: "Serve para achar o pedido depois." })}
          </div>
        </fieldset>
        <fieldset className="pilha">
          <legend>Entrega</legend>
          {cotacao.envio && cotacao.retirada.ativa && (
            <div className="escolhas">
              <label className="escolha"><input type="radio" name="entrega" checked={tipo === "envio"} onChange={() => setEntrega("envio")} />Receber em casa</label>
              <label className="escolha"><input type="radio" name="entrega" checked={tipo === "retirada"} onChange={() => setEntrega("retirada")} />Retirar pessoalmente, sem frete</label>
            </div>
          )}
          {tipo === "retirada" ? <p className="aviso descricao">{cotacao.retirada.texto || "Combinamos o local e o horário pelo WhatsApp."}</p> : (
            <>
              <div className="grade2">{campo("cep", "CEP", { inputMode: "numeric", autoComplete: "postal-code", maxLength: 9, dica: cepMsg })}</div>
              {frete === null && <p className="aviso mal" role="alert">Ainda não entregamos nesse CEP.</p>}
              {campo("rua", "Rua", { autoComplete: "address-line1" })}
              <div className="grade2">{campo("numero", "Número", { maxLength: 20 })}{campo("complemento", "Complemento (opcional)", { maxLength: 80 })}</div>
              {campo("bairro", "Bairro", { autoComplete: "address-level3" })}
              <div className="grade2">
                {campo("cidade", "Cidade", { autoComplete: "address-level2" })}
                <div className="campo">
                  <label htmlFor="uf">Estado</label>
                  <select id="uf" autoComplete="address-level1" value={d.uf} onChange={(e) => setD((a) => ({ ...a, uf: e.target.value }))} aria-invalid={!!erros.uf} aria-describedby="uf-info">
                    <option value="">Escolha</option>{UFS.map((u) => <option key={u}>{u}</option>)}
                  </select>
                  <span id="uf-info" className="erro">{erros.uf}</span>
                </div>
              </div>
            </>
          )}
          <div className="campo"><label htmlFor="observacao">Recado para a loja (opcional)</label><textarea id="observacao" maxLength={500} value={d.observacao} onChange={(e) => setD((a) => ({ ...a, observacao: e.target.value }))} /></div>
        </fieldset>
      </div>
      <aside className="resumo" aria-label="Resumo do pedido">
        <h2 style={{ fontSize: "1.35rem" }}>Seu pedido</h2>
        <ul className="pilha" style={{ gap: 8 }}>{linhas.map((l) => <li key={l.opcaoId + l.personalizacao}>{l.quantidade}x {l.c!.nome}{l.c!.opcaoNome && `, ${l.c!.opcaoNome}`}</li>)}</ul>
        <dl className="valores">
          <div><dt>Peças</dt><dd>{reais(subtotal)}</dd></div>
          <div><dt>Frete</dt><dd>{frete === undefined ? "Digite o CEP" : frete === null ? "Indisponível" : frete === 0 ? "Grátis" : reais(frete)}</dd></div>
          <div className="total"><dt>Total</dt><dd>{reais(total)}</dd></div>
        </dl>
        {erro && <p className="aviso mal" role="alert">{erro}</p>}
        <button className="btn largo" disabled={enviando || frete === null}>{enviando ? "Criando pedido…" : "Fazer pedido e ver o Pix"}</button>
        <p className="pequeno suave">Você paga na próxima tela. Usamos seus dados só para cuidar deste pedido. <Link href="/privacidade">Privacidade</Link></p>
      </aside>
    </form>
  );
}
