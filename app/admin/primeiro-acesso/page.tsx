import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { existeAdmin } from "@/lib/auth";
import { FormPrimeiroAcesso } from "@/components/admin/Acesso";

// O endereço pode levar o código de ativação: nunca repassar para outro site.
export const metadata: Metadata = { title: "Primeiro acesso", referrer: "no-referrer" };

export default async function PrimeiroAcesso({ searchParams }: PageProps<"/admin/primeiro-acesso">) {
  const { codigo } = await searchParams;
  if (await existeAdmin()) redirect("/admin/entrar");
  return (
    <main className="acesso pilha">
      <div className="pilha curta"><h1>Primeiro acesso</h1><p className="suave">Crie o e-mail e a senha que você vai usar para entrar no painel. Isso só é feito uma vez.</p></div>
      <FormPrimeiroAcesso codigo={typeof codigo === "string" ? codigo.slice(0, 300) : ""} />
    </main>
  );
}
