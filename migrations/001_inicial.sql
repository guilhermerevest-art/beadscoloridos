create table categorias (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  slug text not null unique,
  posicao int not null default 0,
  criado_em timestamptz not null default now()
);

create table produtos (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  slug text not null unique,
  descricao text not null default '',
  medidas text not null default '',
  categoria_id uuid references categorias(id) on delete set null,
  ativo boolean not null default false,
  destaque boolean not null default false,
  personalizavel boolean not null default false,
  prazo_dias int not null default 3 check (prazo_dias >= 0),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index on produtos (categoria_id);

-- Todo produto tem ao menos uma opção. Preço e estoque moram aqui.
create table opcoes (
  id uuid primary key default gen_random_uuid(),
  produto_id uuid not null references produtos(id) on delete cascade,
  nome text not null default '',
  preco int not null check (preco > 0),
  estoque int check (estoque >= 0), -- nulo = feito sob encomenda, sem limite
  posicao int not null default 0
);
create index on opcoes (produto_id);

create table imagens (
  id uuid primary key default gen_random_uuid(),
  produto_id uuid not null references produtos(id) on delete cascade,
  alt text not null default '',
  posicao int not null default 0,
  grande bytea not null,
  pequena bytea not null,
  criado_em timestamptz not null default now()
);
create index on imagens (produto_id, posicao);

create table pedidos (
  id uuid primary key default gen_random_uuid(),
  numero bigint generated always as identity (start with 1001) unique,
  token text not null unique,
  chave_envio uuid not null unique, -- impede pedido duplicado por clique duplo
  status text not null default 'aguardando_pagamento' check (status in
    ('aguardando_pagamento','em_conferencia','pago','em_producao','enviado','entregue','cancelado')),
  cliente_nome text not null,
  cliente_email text not null,
  cliente_telefone text not null,
  entrega text not null check (entrega in ('envio','retirada')),
  endereco jsonb,
  observacao text not null default '',
  subtotal int not null check (subtotal > 0),
  frete int not null check (frete >= 0),
  total int not null check (total > 0),
  pix_codigo text not null,
  rastreio text not null default '',
  nota_interna text not null default '',
  expira_em timestamptz not null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index on pedidos (status, criado_em desc);
create index on pedidos (criado_em desc);

create table itens_pedido (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null references pedidos(id) on delete cascade,
  produto_id uuid references produtos(id) on delete set null,
  opcao_id uuid references opcoes(id) on delete set null,
  imagem_id uuid references imagens(id) on delete set null,
  nome text not null,
  opcao_nome text not null default '',
  personalizacao text not null default '',
  preco int not null,
  quantidade int not null check (quantidade > 0),
  baixou_estoque boolean not null default false
);
create index on itens_pedido (pedido_id);

create table eventos_pedido (
  id bigint generated always as identity primary key,
  pedido_id uuid not null references pedidos(id) on delete cascade,
  status text not null,
  mensagem text not null default '',
  autor text not null check (autor in ('cliente','loja','sistema')),
  criado_em timestamptz not null default now()
);
create index on eventos_pedido (pedido_id, id);

create table configuracoes (
  id int primary key check (id = 1),
  dados jsonb not null default '{}',
  atualizado_em timestamptz not null default now()
);
insert into configuracoes (id) values (1);

create table administradores (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  senha_hash text not null,
  criado_em timestamptz not null default now()
);

create table sessoes (
  token_hash text primary key,
  admin_id uuid not null references administradores(id) on delete cascade,
  expira_em timestamptz not null
);

create table limites (
  chave text primary key,
  contagem int not null,
  reinicia_em timestamptz not null
);
