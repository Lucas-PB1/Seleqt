# Fase 3 — SQL manual e execução no admin

## Objetivo

No **admin** (autenticado): CRUD de **relatório** com **SQL escrito na mão**, `dataSourceId`, parâmetros opcionais; **executar** no servidor com limite de tempo/linhas; resposta com **colunas tipadas** + linhas para a tabela (mesmo contrato que a landing usará).

**Pré-requisito:** [fase-02-conexao-bancos.md](./fase-02-conexao-bancos.md).

## Fora desta fase

Rota pública da landing; Gemini.

## Firestore — `reports/{id}` (mínimo)

| Campo                   | Notas                                       |
| ----------------------- | ------------------------------------------- |
| `name`, `description?`  |                                             |
| `dataSourceId`          | FK para fonte                               |
| `sql`                   | SELECT revisado                             |
| `parameterDefinitions?` | Nome/tipo dos placeholders alinhados ao SQL |
| `status`                | `draft` / `published`                       |

## Execução SQL (servidor)

- Apenas **SELECT** na v1; deny-list (`INSERT`, `UPDATE`, `DELETE`, `DROP`, …) ou validação por parser.
- **Parâmetros bind**; nunca concatenar input cru.
- `timeout`, `maxRows`, log resumido (`reportRuns` ou log estruturado).

## Contrato sugerido da API (prévia e landing)

```json
{
  "columns": [
    { "name": "emitido_em", "dbType": "TIMESTAMPTZ", "semantic": "datetime", "nullable": false }
  ],
  "rows": [ … ]
}
```

`semantic` derivado no servidor a partir de `dbType` (text, integer, decimal, date, datetime, boolean, json, id).

## Checklist

- [ ] Salvar/editar relatório no Firestore.
- [ ] Endpoint protegido: executar SQL do relatório + parâmetros validados.
- [ ] UI: editor SQL, parâmetros, botão executar, tabela com formatação por `semantic`.

## Pronto quando

1. SQL real retorna dados corretos na pré-visualização admin.
2. Colunas com `semantic` consistentes para a fase 4.

**Próximo:** [fase-04-landing-execucao.md](./fase-04-landing-execucao.md)
