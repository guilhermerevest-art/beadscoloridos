import Link from "next/link";

export default function NaoEncontrado() {
  return (
    <div className="pilha estreito">
      <h1>Não encontramos isso</h1>
      <p>Pode ter sido excluído ou o endereço está incompleto.</p>
      <div><Link href="/admin" className="btn">Voltar ao início</Link></div>
    </div>
  );
}
