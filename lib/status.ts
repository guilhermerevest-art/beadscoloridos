export const STATUS = ["aguardando_pagamento", "em_conferencia", "pago", "em_producao", "enviado", "entregue", "cancelado"] as const;
export type Status = (typeof STATUS)[number];
export type Entrega = "envio" | "retirada";

export function rotuloStatus(s: Status, entrega: Entrega = "envio"): string {
  switch (s) {
    case "aguardando_pagamento": return "Aguardando pagamento";
    case "em_conferencia": return "Conferindo o Pix";
    case "pago": return "Pagamento confirmado";
    case "em_producao": return "Em produção";
    case "enviado": return entrega === "retirada" ? "Pronto para retirada" : "Enviado";
    case "entregue": return entrega === "retirada" ? "Retirado" : "Entregue";
    case "cancelado": return "Cancelado";
  }
}

/** Para onde a loja pode mover um pedido a partir de cada situação. */
export const PROXIMOS: Record<Status, Status[]> = {
  aguardando_pagamento: ["pago", "cancelado"],
  em_conferencia: ["pago", "aguardando_pagamento", "cancelado"],
  pago: ["em_producao", "enviado", "cancelado"],
  em_producao: ["enviado", "cancelado"],
  enviado: ["entregue", "em_producao"],
  entregue: ["enviado"],
  cancelado: ["pago"], // Pix que chegou depois do prazo: volta se ainda houver estoque
};
