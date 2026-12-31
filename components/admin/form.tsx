"use client";
import { unstable_rethrow } from "next/navigation";
import { startTransition, useActionState, useEffect, useId, useRef, type ComponentProps, type ReactNode, type SubmitEvent } from "react";
import type { Estado } from "@/app/admin/_lib/form";

type Acao = (anterior: Estado, dados: FormData) => Promise<Estado>;

/**
 * useActionState sem o reset automático do React: o que a pessoa digitou fica na tela quando dá erro
 * (inclusive se a internet cair no meio do envio).
 */
export function useFormulario(acao: Acao, aoSalvar?: (form: HTMLFormElement) => void) {
  const ref = useRef<HTMLFormElement>(null);
  const [estado, enviar, pendente] = useActionState<Estado, FormData>(async (anterior, dados) => {
    try {
      return await acao(anterior, dados);
    } catch (e) {
      unstable_rethrow(e);
      return { erro: "Não foi possível salvar. Confira sua internet e tente de novo." };
    }
  }, {});
  const salvar = useRef(aoSalvar);
  useEffect(() => { salvar.current = aoSalvar; });
  useEffect(() => {
    if (estado.campos) ref.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
    if (estado.ok && ref.current) salvar.current?.(ref.current);
  }, [estado]);
  const form = {
    ref, action: enviar, noValidate: true,
    onSubmit(e: SubmitEvent<HTMLFormElement>) {
      e.preventDefault();
      const dados = new FormData(e.currentTarget);
      startTransition(() => enviar(dados));
    },
  };
  return { estado, pendente, form, erro: (campo: string) => estado.campos?.[campo] };
}

export function Retorno({ estado }: { estado: Estado }) {
  return (
    <div aria-live="polite" className="retorno">
      {estado.erro ? <p className="aviso mal">{estado.erro}</p> : estado.ok ? <p className="aviso ok">{estado.ok}</p> : null}
    </div>
  );
}

export function Enviar({ pendente, children, enviando = "Salvando...", className = "btn" }: { pendente: boolean; children: ReactNode; enviando?: string; className?: string }) {
  return <button type="submit" className={className} disabled={pendente}>{pendente ? enviando : children}</button>;
}

type Extra = { rotulo: ReactNode; dica?: ReactNode; erro?: string };
function useLigacao({ rotulo, dica, erro }: Extra, idDado?: string) {
  const gerado = useId();
  const id = idDado ?? gerado;
  const descricao = [dica && `${id}-d`, erro && `${id}-e`].filter(Boolean).join(" ") || undefined;
  const envolver = (controle: ReactNode) => (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      {dica && <p className="dica" id={`${id}-d`}>{dica}</p>}
      {controle}
      {erro && <p className="erro" id={`${id}-e`}>{erro}</p>}
    </div>
  );
  return { envolver, liga: { id, "aria-describedby": descricao, "aria-invalid": erro ? true : undefined } as const };
}

export function Campo({ rotulo, dica, erro, id, ...p }: Extra & ComponentProps<"input">) {
  const { envolver, liga } = useLigacao({ rotulo, dica, erro }, id);
  return envolver(<input {...p} {...liga} />);
}
export function Area({ rotulo, dica, erro, id, ...p }: Extra & ComponentProps<"textarea">) {
  const { envolver, liga } = useLigacao({ rotulo, dica, erro }, id);
  return envolver(<textarea {...p} {...liga} />);
}
export function Escolha({ rotulo, dica, erro, id, ...p }: Extra & ComponentProps<"select">) {
  const { envolver, liga } = useLigacao({ rotulo, dica, erro }, id);
  return envolver(<select {...p} {...liga} />);
}
export function Marcar({ rotulo, dica, ...p }: { rotulo: ReactNode; dica?: ReactNode } & ComponentProps<"input">) {
  const id = useId();
  return (
    <label className="marcar">
      <input type="checkbox" {...p} aria-labelledby={`${id}-r`} aria-describedby={dica ? `${id}-d` : undefined} />
      <span><span id={`${id}-r`}>{rotulo}</span>{dica && <span className="suave pequeno bloco" id={`${id}-d`}>{dica}</span>}</span>
    </label>
  );
}
