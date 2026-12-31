// O desenho em contas vira a capa e a foto real passa para segunda imagem. Todas as opções ficam com 3 unidades à pronta entrega.
export default async function aplicar(tx) {
  let n = 0;
  for (const slug of ["stitch", "homem-aranha", "snoopy-com-girassol", "minion", "patrick", "escudo-botafogo"]) {
    const imgs = await tx`select i.id, i.alt from imagens i join produtos p on p.id = i.produto_id where p.slug = ${slug} order by i.posicao, i.criado_em, i.id`;
    const capa = imgs.find((i) => i.alt.endsWith("desenho ilustrativo em contas"));
    if (!capa) continue;
    const ordem = [capa, ...imgs.filter((i) => i !== capa)];
    for (const [pos, i] of ordem.entries()) await tx`update imagens set posicao = ${pos} where id = ${i.id}`;
    n++;
  }
  console.log(`Capas trocadas: ${n}`);

  // O estoque antigo fica no log da publicação, para poder voltar atrás.
  const antes = await tx`select p.slug, o.nome, o.estoque from opcoes o join produtos p on p.id = o.produto_id order by p.slug, o.posicao`;
  for (const o of antes) console.log(`Estoque: ${o.slug} ${o.nome} de ${o.estoque ?? "sob encomenda"} para 3`);
  await tx`update opcoes set estoque = 3`;
  await tx`update produtos set prazo_dias = 0, atualizado_em = now()`; // a página passa a dizer "Pronta para envio depois do pagamento"
  await tx`update produtos set descricao = regexp_replace(descricao, ' feit[oa] sob encomenda\.', ' em hama beads.'), atualizado_em = now() where descricao ~ ' feit[oa] sob encomenda\.'`;
}
