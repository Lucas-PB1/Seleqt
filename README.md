# Seleqt

> Do SQL à página pública. Auto-hospedável, open source (AGPL-3.0).

Conecte seus bancos (PostgreSQL, MySQL/MariaDB, SQL Server), escreva uma consulta `SELECT`, valide e
publique como uma página de relatório responsiva (`/r/<slug>`), com filtros, busca, gráfico e
exportação CSV. Roda em um único container, com dados em SQLite e login local (ou em PostgreSQL, se preferir, como na Vercel).

![Relatório público](docs/screenshots/relatorio.png)

<p>
  <img src="docs/screenshots/relatorio-grafico.png" alt="Visão em gráfico" width="49%">
  <img src="docs/screenshots/relatorio-mobile.png" alt="Versão mobile" width="22%">
  <img src="docs/screenshots/admin.png" alt="Painel administrativo" width="49%">
</p>

## Instalação rápida (Docker)

Precisa de Docker (com `docker compose`) e git. Um comando instala e inicia tudo:

```bash
curl -fsSL https://raw.githubusercontent.com/Lucas-PB1/seleqt/main/install.sh | sh
```

Ele clona o projeto em `./seleqt`, cria o `.env` com um `AUTH_SECRET` aleatório, baixa a imagem
`ghcr.io/lucas-pb1/seleqt` (se ainda não existir, constrói localmente) e sobe o container.
Para rodar de novo e **atualizar**, execute o mesmo comando (ou `sh install.sh` dentro da pasta).
Opções: `SELEQT_DIR`, `SELEQT_REF`, `SELEQT_PORT`, `SELEQT_URL` e `SELEQT_VERSION` (tag da imagem), por exemplo:

```bash
curl -fsSL https://raw.githubusercontent.com/Lucas-PB1/seleqt/main/install.sh | SELEQT_PORT=8080 sh
```

Prefere o passo a passo manual?

```bash
git clone https://github.com/Lucas-PB1/seleqt.git seleqt && cd seleqt
cp .env.example .env        # opcional: ajuste AUTH_URL, GEMINI_API_KEY…
docker compose up -d
```

Abra <http://localhost:3000>: na primeira vez o app pede para **criar o administrador** (`/setup`).
Os dados ficam no volume `seleqt-data` (`/data/app.db`). **Faça backup desse volume**: ele também
guarda o segredo que cifra as strings de conexão.

Para experimentar com bancos de exemplo:

```bash
docker compose --profile demo up -d
pnpm db:populate    # carrega dados de exemplo
# fonte de dados: postgres://relatorios_readonly:readonly_pass@demo-vendas:5432/relatorios_test
```

## Funcionalidades

- **Fontes de dados** somente leitura: PostgreSQL, MySQL/MariaDB, SQL Server, com presets (Supabase, Neon, Aurora, Azure SQL…).
- **Relatórios** em SQL com parâmetros `:nome` detectados automaticamente.
- **Página pública** com filtros, busca, ordenação, gráfico de barras, cópia de link e **CSV**.
- **Assistente de IA** (opcional, Gemini) para escrever e corrigir consultas.
- **Usuários locais** gerenciados em `/admin/users`; sem dependência de serviços externos.
- Layout pensado para celular.

## Configuração

| Variável                          | Padrão                    | Descrição                                                                  |
| --------------------------------- | ------------------------- | -------------------------------------------------------------------------- |
| `AUTH_SECRET`                     | gerado e salvo em `/data` | Assina sessões e cifra as conexões. Não troque depois de cadastrar fontes. |
| `AUTH_URL`                        | `http://localhost:3000`   | URL pública (use HTTPS em produção).                                       |
| `NEXT_PUBLIC_SITE_URL`            | igual                     | Links e imagem de compartilhamento.                                        |
| `DATABASE_PATH`                   | `/data/app.db` (Docker)   | Arquivo SQLite (usado quando `DATABASE_URL` não está definida).            |
| `DATABASE_URL`                    | vazio                     | `postgres://…`: guarda os dados do app em PostgreSQL em vez de SQLite.     |
| `DATABASE_POOL_MAX`               | 5 (1 na Vercel)           | Máximo de conexões do pool com o Postgres.                                 |
| `GEMINI_API_KEY` / `GEMINI_MODEL` | vazio                     | Habilita a IA.                                                             |

## Banco de dados do app: SQLite ou PostgreSQL

Por padrão o Seleqt guarda usuários, fontes e relatórios em **SQLite** (um arquivo, ideal para um
container com volume). Para hospedagens sem disco persistente, como a **Vercel**, defina
`DATABASE_URL` e o app passa a usar **PostgreSQL** (as tabelas são criadas na primeira requisição):

1. Crie um Postgres (Neon, Supabase ou Vercel Postgres, pelo Marketplace). Em serverless, prefira a
   URL **com pooler**.
2. No projeto da Vercel, defina `DATABASE_URL`, `AUTH_SECRET` (obrigatório: não há `/data` para
   gerá-lo), `AUTH_URL` e `NEXT_PUBLIC_SITE_URL`.
3. As fontes de dados precisam ser acessíveis pela internet a partir da Vercel.

Não há migração automática entre os dois modos: ao trocar de SQLite para Postgres, recadastre as
fontes e os relatórios.

## Segurança

Só `SELECT`/`WITH`, com validador por tokenização e timeout por consulta. **Use sempre um usuário
de banco somente leitura.** Detalhes e como reportar falhas: [SECURITY.md](SECURITY.md).

## Desenvolvimento

Node.js 22.13+ (recomendado 24) e pnpm 10.

```bash
pnpm install
cp .env.example .env.local   # defina AUTH_SECRET
pnpm dev
pnpm exec tsc --noEmit && pnpm lint && pnpm test
```

Veja [CONTRIBUTING.md](CONTRIBUTING.md), [CHANGELOG.md](CHANGELOG.md) e
[docs/identidade-visual.md](docs/identidade-visual.md).

## Licença

[GNU AGPL-3.0](LICENSE). Você pode usar, modificar e até cobrar por serviços com o Seleqt, mas
quem distribuir ou oferecer uma versão modificada como serviço de rede deve disponibilizar o
código-fonte sob a mesma licença. A AGPL **não** proíbe a venda.
