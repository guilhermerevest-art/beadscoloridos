import type { Metadata } from "next";
import { Carrinho } from "@/components/loja/Carrinho";
export const metadata: Metadata = { title: "Carrinho", robots: { index: false } };
export default function P() { return <div className="caixa secao"><h1>Carrinho</h1><Carrinho /></div>; }
