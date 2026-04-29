This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Documentação de planejamento

- [docs/planejamento/README.md](./docs/planejamento/README.md) — roadmap em fases (login → bancos → SQL → landing → Gemini)
- [docs/planejamento/diretrizes.md](./docs/planejamento/diretrizes.md) — Firebase (Google + e-mail/senha, Storage/avatar), Clean Code, DRY, SOLID, feature pattern, ESLint/Prettier/Trivago

Qualidade: `pnpm lint`, `pnpm format` / `pnpm format:check`, `pnpm test` / `pnpm test:coverage`.

## Banco Postgres local para testes

Suba a base seedada:

```bash
docker compose up -d postgres
```

A aplicação usa o `connectionRef` `FINANCEIRO`, resolvido em `.env.local`:

```txt
POSTGRES_CONNECTION_FINANCEIRO=postgres://relatorios_readonly:readonly_pass@localhost:54329/relatorios_test
```

Para testar o admin localmente sem Firebase, `.env.local` pode habilitar:

```txt
DEV_AUTH_ENABLED=true
DEV_AUTH_EMAIL=admin@example.com
DEV_AUTH_PASSWORD=admin123
ADMIN_EMAIL_ALLOWLIST=admin@example.com
```

Em producao, o login Google tambem passa pelo Firebase Auth: configure as
variaveis `NEXT_PUBLIC_FIREBASE_*` para o popup no browser e `FIREBASE_*` /
`GOOGLE_APPLICATION_CREDENTIALS` para o Firebase Admin validar o ID token no
backend antes de criar a sessao NextAuth.

Exemplo de SQL para criar um relatório:

```sql
select
  c.nome as cliente,
  v.nome as vendedor,
  p.status,
  p.total,
  p.emitido_em
from pedidos p
join clientes c on c.id = p.cliente_id
join vendedores v on v.id = p.vendedor_id
order by p.emitido_em desc
```

Verificar status:

```bash
docker compose ps
```

Parar:

```bash
docker compose down
```

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
