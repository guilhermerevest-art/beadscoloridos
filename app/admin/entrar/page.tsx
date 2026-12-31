import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { adminAtual, existeAdmin } from "@/lib/auth";
import { FormEntrar } from "@/components/admin/Acesso";

export const metadata: Metadata = { title: "Entrar" };

export default async function Entrar() {
  if (await adminAtual()) redirect("/admin");
  if (!(await existeAdmin())) redirect("/admin/primeiro-acesso");
  return (
    <main className="acesso pilha">
      <div className="pilha curta"><h1>Painel da loja</h1><p className="suave">Entre para cuidar dos pedidos e produtos.</p></div>
      <FormEntrar />
    </main>
  );
}
