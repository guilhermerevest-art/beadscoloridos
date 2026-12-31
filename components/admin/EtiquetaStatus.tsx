import { rotuloStatus, type Entrega, type Status } from "@/lib/status";

const TOM: Record<Status, string> = { aguardando_pagamento: "", em_conferencia: "atencao", pago: "ok", em_producao: "ok", enviado: "ok", entregue: "", cancelado: "mal" };
export function EtiquetaStatus({ status, entrega }: { status: Status; entrega: Entrega }) {
  return <span className={`etiqueta ${TOM[status]}`}>{rotuloStatus(status, entrega)}</span>;
}
