# Contribuindo

Obrigado por querer ajudar! Contribuições de qualquer tamanho são bem-vindas: bugs, docs,
traduções, novos conectores de banco, ideias.

## Antes de começar

- Procure uma issue existente ou abra uma para discutir mudanças grandes antes de programar.
- Leia o [Código de Conduta](CODE_OF_CONDUCT.md).
- Vulnerabilidades: veja o [SECURITY.md](SECURITY.md), não abra issue pública.

## Ambiente de desenvolvimento

Requer Node.js 22.13+ (recomendado 24), [pnpm](https://pnpm.io/) 10 e, opcionalmente, Docker.

```bash
pnpm install
cp .env.example .env.local     # defina AUTH_SECRET (openssl rand -base64 32)
pnpm db:up && pnpm db:populate # opcional: bancos Postgres de demonstração
pnpm dev                       # http://localhost:3000 → /setup cria o primeiro admin
```

Os dados do app ficam em SQLite (`DATABASE_PATH`, padrão `./data/app.db`) ou, se `DATABASE_URL` estiver definida, em PostgreSQL. Para rodar os testes do driver Postgres: `TEST_DATABASE_URL=postgres://… pnpm test` (use um banco descartável: a tabela `docs` é recriada).

## Antes de abrir o PR

```bash
pnpm exec tsc --noEmit
pnpm lint
pnpm test
pnpm format:check
```

Este projeto usa uma versão do Next.js com mudanças incompatíveis; consulte
`node_modules/next/dist/docs/` antes de mexer em convenções do framework.

## Estrutura

- `app/`: rotas (App Router). `features/<área>/`: componentes, lib e server por domínio.
- `features/report-runner/`: motores SQL (`postgres`, `mysql`, `mssql`) e o validador `sql-guard`.
- `features/data-sources/lib/engines.ts`: registro de motores e presets de provedores.
- `features/shared/server/database.ts`: escolhe o driver (`sqlite-store.ts` ou `postgres-store.ts`).
- `lib/brand.ts`: nome e marca em um único lugar.

### Adicionando um conector

1. Implemente o motor em `features/report-runner/server/` com `assertReadOnlySelectSql` e timeout.
2. Registre em `engines.ts` (e `sql-engines.ts`).
3. Estenda `sql-guard.ts` com as regras do dialeto, com testes.

## Commits e PRs

- Mensagens claras, no imperativo. Um PR, um assunto.
- Inclua testes para lógica nova, principalmente no validador de SQL.
- Ao contribuir, você concorda que sua contribuição é licenciada sob a
  [AGPL-3.0](LICENSE), a mesma do projeto.
