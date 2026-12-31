import type { Metadata } from "next";
import { Finalizar } from "@/components/loja/Finalizar";
export const metadata: Metadata = { title: "Finalizar pedido", robots: { index: false } };
export default function P() { return <div className="caixa secao"><h1>Finalizar pedido</h1><Finalizar /></div>; }
