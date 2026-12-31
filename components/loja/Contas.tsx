import type { Ilustracao } from "@/lib/ilustracoes";
/** Ilustração feita de contas, usada no lugar de banco de imagens. Todas são quadradas. */
export function Contas({ nome, alt, className, principal }: { nome: Ilustracao; alt: string; className?: string; principal?: boolean }) {
  return <div className={className}><img src={`/desenho/${nome}`} alt={alt} width="600" height="600" style={{ width: "100%", height: "auto" }} loading={principal ? "eager" : "lazy"} fetchPriority={principal ? "high" : undefined} /></div>;
}
