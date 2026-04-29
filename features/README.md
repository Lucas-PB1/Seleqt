# Features

Código organizado por **feature** (módulos coesos). Pastas `server/` acedem a dados (Firebase Admin, SQL) **só no backend**, com **`auth()` (NextAuth)**; a UI não trafega segredos.

Convenção completa: [docs/planejamento/diretrizes.md](../docs/planejamento/diretrizes.md).

## Features v1

- `auth`: NextAuth/Auth.js, Google via Firebase ID token, Credentials via Firebase Auth server-side e autorização admin.
- `users`: perfil/role em Firestore com fallback em memória para desenvolvimento sem Firebase.
- `data-sources`: metadados de fontes Postgres, `connectionRef` e schema Markdown.
- `reports`: CRUD de relatórios, SQL, parâmetros, publicação e tokens públicos.
- `report-runner`: validação SELECT, binds nomeados, paginação, execução Postgres read-only e tipos semânticos.
- `public-reports`: landing `/r/{slug}` e contrato público `{ columns, rows, pageInfo }`.
- `ai-sql`: Gemini server-only para rascunhos SQL com revisão humana.
