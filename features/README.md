# Features

Código organizado por **feature** (módulos coesos). Pastas `server/` acedem a dados (SQLite ou PostgreSQL, SQL das fontes) **só no backend**, com **`auth()` (NextAuth)**; a UI não trafega segredos.

Convenções: veja o [CONTRIBUTING.md](../CONTRIBUTING.md).

## Features v1

- `auth`: Auth.js com login local (e-mail e senha, scrypt) e primeiro acesso em `/setup`.
- `users`: usuários em SQLite; gestão em `/admin/users`.
- `data-sources`: metadados de fontes Postgres, `connectionRef` e schema Markdown.
- `reports`: CRUD de relatórios, SQL, parâmetros, publicação e tokens públicos.
- `report-runner`: validação SELECT, binds nomeados, paginação, execução Postgres read-only e tipos semânticos.
- `public-reports`: landing `/r/{slug}` e contrato público `{ columns, rows, pageInfo }`.
- `ai-sql`: Gemini server-only para rascunhos SQL com revisão humana.
