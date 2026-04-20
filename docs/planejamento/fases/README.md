# Roadmap por fases

Ordem: **login → bancos → SQL no admin → landing → Gemini**. Cada fase fecha um incremento testável.

| #   | Fase                                              | Entrega                                                                   |
| --- | ------------------------------------------------- | ------------------------------------------------------------------------- |
| 1   | [Login](./fase-01-login.md)                       | Admin autenticado; API valida ID token com Admin SDK.                     |
| 2   | [Conexão aos bancos](./fase-02-conexao-bancos.md) | `dataSources` + segredo só no servidor; “testar conexão” OK.              |
| 3   | [SQL no admin](./fase-03-sql-execucao-admin.md)   | Relatório com SQL manual; execução + colunas tipadas na prévia.           |
| 4   | [Landing](./fase-04-landing-execucao.md)          | `/r/{slug}` publicado; mesma API `columns` + `rows`; formatação por tipo. |
| 5   | [Gemini 2.5](./fase-05-gemini-sql.md)             | Prompt → rascunho SQL com MD de schema → revisão → salvar.                |

Depois da fase 5: Storage de imagens, Analytics e multi-tenant podem evoluir conforme necessidade.
