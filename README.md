# Beads Coloridos

Loja de peças artesanais em hama beads: vitrine, carrinho, pedido com Pix, acompanhamento e painel de administração, tudo pensado para o celular.

## Como funciona

- **Next.js** na Vercel e **Postgres** próprio. As fotos ficam no banco, em dois tamanhos.
- **Pix**: o site gera o QR Code e o copia e cola com o valor do pedido. A confirmação é manual: a loja confere no banco e confirma no painel.
- **Estoque**: a peça é reservada quando o pedido é feito e volta se o pedido for cancelado ou vencer.
- **WhatsApp**: avisos pela Evolution API v2. A conexão é feita em `/admin/whatsapp`, por QR Code ou código.
- **Tarefa agendada** (`/api/tarefas`, a cada 10 minutos): cancela pedidos vencidos e reenvia avisos que falharam.

## Rodar no computador

```bash
cp .env.example .env.local   # preencha DATABASE_URL e SETUP_TOKEN
npm install
node --env-file=.env.local scripts/migrate.mjs
npm run dev
```

Abra `/admin/primeiro-acesso` e use o `SETUP_TOKEN` para criar o login do painel.

## Testes

```bash
npm run typecheck
TESTE_DATABASE_URL=postgresql://... npm test   # use um banco só de testes: ele é apagado
```

## Publicar

Cada envio para a `main` publica na Vercel. O build de produção aplica as migrações pendentes de `migrations/`, sem nunca apagar dados. As variáveis estão descritas em `.env.example`.

O repositório é público: nunca coloque senhas, chaves ou documentos no código.
