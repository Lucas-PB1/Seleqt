# Relatórios SQL

Sistema seguro de **publicação de relatórios a partir de consultas SQL**. Você conecta fontes
PostgreSQL, MySQL/MariaDB e SQL Server, valida as consultas e publica páginas responsivas de relatório, com login e painel
administrativo.

## O que faz

- **Fontes de dados:** cadastro de conexões PostgreSQL, MySQL/MariaDB e SQL Server (somente leitura), com provedores prontos (Supabase, Neon, Aurora, Azure SQL…).
- **Relatórios:** escreva a consulta SQL, valide e publique em uma página própria (`/r/<slug>`).
- **Página pública:** filtros por parâmetro, busca e ordenação na tabela, scroll infinito, copiar link e **exportar CSV** (`/api/public/reports/<slug>/export`).
- **Duplicar relatório:** cria um rascunho privado a partir de outro.
- **Assistente de IA:** apoio para montar a consulta e os filtros.
- **Painel admin:** gerencia fontes, relatórios e usuários.

## Segurança

- Só `SELECT`/`WITH` somente leitura, com timeout por consulta (Postgres, MySQL e SQL Server).
- Em **produção**, defina `ADMIN_EMAIL_ALLOWLIST`: com a lista vazia ninguém vira admin
  (fora de produção a lista vazia libera qualquer login, para facilitar o desenvolvimento).

## Tecnologia

Next.js, React, Tailwind CSS, NextAuth com Firebase Auth, Postgres e MySQL, Docker (bases de teste) e
Vitest.

## Como rodar

Requer Node.js, [pnpm](https://pnpm.io/) e Docker.

```bash
pnpm install
pnpm db:up           # sobe as bases Postgres de teste
pnpm db:populate     # carrega os dados de exemplo
pnpm dev             # http://localhost:3000
```

## Deploy (Vercel)

Projeto `relatorios-sql`, ligado a este repositório (branch `main` = produção). Variáveis:

| Variável | Obrigatória | Observação |
| --- | --- | --- |
| `AUTH_SECRET` | sim | também cifra as URLs das fontes de dados |
| `AUTH_TRUST_HOST` | sim | `true` |
| `ADMIN_EMAIL_ALLOWLIST` | sim | e-mails admin, separados por vírgula |
| `FIREBASE_*`, `NEXT_PUBLIC_FIREBASE_*` | sim | Auth + Firestore; sem Firestore os dados ficam só na memória do servidor e somem |
| `GEMINI_API_KEY` | opcional | habilita a IA |
| `POSTGRES_CONNECTION_*` | opcional | conexões referenciadas por `connectionRef` |

## Documentação de planejamento

- [docs/planejamento/README.md](./docs/planejamento/README.md) — roadmap em fases (login → bancos → SQL → landing → Gemini)
- [docs/identidade-visual.md](./docs/identidade-visual.md) — logo, cores, tipografia e padrões de UI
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
