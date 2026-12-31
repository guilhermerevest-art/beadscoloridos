"use client";
export function Quantidade({ valor, max, min = 1, mudar, rotulo }: { valor: number; max: number; min?: number; mudar: (n: number) => void; rotulo: string }) {
  return (
    <div className="qtd" role="group" aria-label={rotulo}>
      <button type="button" aria-label="Diminuir" disabled={valor <= min} onClick={() => mudar(valor - 1)}>−</button>
      <output aria-live="polite">{valor}</output>
      <button type="button" aria-label="Aumentar" disabled={valor >= max} onClick={() => mudar(valor + 1)}>+</button>
    </div>
  );
}
