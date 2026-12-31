"use client";
import { acaoEntrar, acaoPrimeiroAcesso } from "@/app/admin/actions";
import { Campo, Enviar, Retorno, useFormulario } from "./form";

export function FormEntrar() {
  const { estado, pendente, form, erro } = useFormulario(acaoEntrar);
  return (
    <form {...form} className="pilha">
      <Campo rotulo="E-mail" name="email" type="email" autoComplete="username" erro={erro("email")} />
      <Campo rotulo="Senha" name="senha" type="password" autoComplete="current-password" erro={erro("senha")} />
      <Retorno estado={estado} />
      <Enviar pendente={pendente} enviando="Entrando..." className="btn largo">Entrar</Enviar>
    </form>
  );
}

export function FormPrimeiroAcesso({ codigo }: { codigo: string }) {
  const { estado, pendente, form, erro } = useFormulario(acaoPrimeiroAcesso);
  return (
    <form {...form} className="pilha">
      <Campo rotulo="Código de ativação" dica="É o código que veio junto com a instalação da loja." name="codigo" defaultValue={codigo} autoComplete="off" autoCapitalize="none" spellCheck={false} erro={erro("codigo")} />
      <Campo rotulo="Seu e-mail" name="email" type="email" autoComplete="username" erro={erro("email")} />
      <Campo rotulo="Crie uma senha" dica="Pelo menos 10 caracteres. Uma frase curta funciona bem." name="senha" type="password" autoComplete="new-password" erro={erro("senha")} />
      <Campo rotulo="Repita a senha" name="repetir" type="password" autoComplete="new-password" erro={erro("repetir")} />
      <Retorno estado={estado} />
      <Enviar pendente={pendente} enviando="Criando acesso..." className="btn largo">Criar acesso</Enviar>
    </form>
  );
}
