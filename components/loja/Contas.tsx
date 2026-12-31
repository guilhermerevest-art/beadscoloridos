import { svgDesenho, type Desenho } from "@/lib/desenhos";
/** Ilustração feita de contas, usada no lugar de banco de imagens. */
export function Contas({ nome, alt, className, ...o }: { nome: Desenho; alt: string; className?: string; fundo?: string; pino?: string; margem?: number }) {
  return <div className={className} role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true} dangerouslySetInnerHTML={{ __html: svgDesenho(nome, o) }} />;
}
