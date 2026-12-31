-- Fila de mensagens: o aviso é gravado junto com o pedido e enviado depois,
-- então uma falha do WhatsApp nunca atrapalha a compra nem se perde.
create table avisos (
  id bigint generated always as identity primary key,
  pedido_id uuid references pedidos(id) on delete cascade,
  destino text not null check (destino in ('loja','cliente')),
  telefone text not null,
  texto text not null,
  situacao text not null default 'pendente' check (situacao in ('pendente','enviado','falhou')),
  tentativas int not null default 0,
  proxima_em timestamptz not null default now(),
  erro text not null default '',
  criado_em timestamptz not null default now(),
  enviado_em timestamptz
);
create index on avisos (situacao, proxima_em);
create index on avisos (pedido_id);
