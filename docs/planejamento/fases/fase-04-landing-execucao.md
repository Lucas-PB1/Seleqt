# Fase 4 — Landing e execução pública

## Objetivo

Rota **fora do admin** (ex.: `/r/{publicSlug}`): carregar relatório **publicado**, executar o **mesmo SQL** no servidor (read-only) e renderizar **columns + rows** com formatação por tipo. **Datas, textos e nomes de relações** vêm do **SQL** (`JOIN`, `CASE`, funções); a landing não resolve FK sozinha.

**Pré-requisito:** [fase-03-sql-execucao-admin.md](./fase-03-sql-execucao-admin.md).

## Fora desta fase

Gemini (fase 5).

## Firestore — campos extras em `reports`

| Campo                 | Notas                                                             |
| --------------------- | ----------------------------------------------------------------- |
| `publicEnabled`       | `true` + `published` para aparecer na landing                     |
| `publicSlug`          | Único; URL pública                                                |
| `publicAccess`        | `open` \| `token` (query `?t=`) \| `auth` (Firebase Auth)         |
| `defaultTimezone?`    | IANA, ex. `America/Sao_Paulo`                                     |
| `columnPresentation?` | Override opcional por coluna: `semantic`, `headerLabel`, `format` |

## UI

- Tabela responsiva; `NULL` exibido de forma fixa (ex. “—”).
- Paginação ou virtualização se muitas linhas.
- SEO: título/descrição do relatório; **sem** dados sensíveis em meta.

## Checklist

- [ ] Slug único; draft / `publicEnabled: false` não acessível.
- [ ] Loader/API pública conforme `publicAccess`.
- [ ] Mesma lógica de `semantic` da fase 3.
- [ ] (Opcional) Evento Analytics agregado, sem PII.

## Pronto quando

1. Link público mostra o mesmo resultado esperado da prévia admin.
2. Relatório não publicado não vaza na URL pública.

**Próximo:** [fase-05-gemini-sql.md](./fase-05-gemini-sql.md)
