"use client";
import { useState } from "react";
export function Galeria({ nome, imagens }: { nome: string; imagens: { id: string; alt: string }[] }) {
  const [n, setN] = useState(0);
  const i = imagens[n] ?? imagens[0];
  return (
    <div className="galeria">
      <div className="foto">{i ? <img src={`/img/${i.id}/g`} alt={i.alt || nome} width="1200" height="1200" fetchPriority="high" /> : <span className="sem-foto">Foto em breve</span>}</div>
      {imagens.length > 1 && (
        <div className="minis">
          {imagens.map((m, k) => <button key={m.id} type="button" aria-pressed={k === n} aria-label={`Ver foto ${k + 1} de ${imagens.length}`} onClick={() => setN(k)}><img src={`/img/${m.id}/p`} alt="" width="72" height="72" /></button>)}
        </div>
      )}
    </div>
  );
}
