"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITENS = [
  ["/admin", "Início"], ["/admin/pedidos", "Pedidos"], ["/admin/produtos", "Produtos"],
  ["/admin/categorias", "Categorias"], ["/admin/whatsapp", "WhatsApp"], ["/admin/configuracoes", "Configurações"],
] as const;

export function Nav() {
  const atual = usePathname();
  return (
    <nav aria-label="Painel">
      <ul className="adm-nav">
        {ITENS.map(([href, nome]) => {
          const aqui = href === "/admin" ? atual === href : atual === href || atual.startsWith(`${href}/`);
          return <li key={href}><Link href={href} aria-current={aqui ? "page" : undefined}>{nome}</Link></li>;
        })}
      </ul>
    </nav>
  );
}
