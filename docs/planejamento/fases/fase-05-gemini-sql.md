# Fase 5 — Gemini 2.5 (sugestão de SQL)

## Objetivo

No **admin**: pedido em **linguagem natural** → **Gemini 2.5** (só no servidor) → **rascunho SQL** usando o **schema em Markdown** da fonte → **edição humana obrigatória** → salvar/publicar. Não executar nem publicar SQL gerado sem ação explícita do usuário.

**Pré-requisitos:** [fase-03](./fase-03-sql-execucao-admin.md); ideal [fase-04](./fase-04-landing-execucao.md) para testar end-to-end.

## Schema em Markdown (por banco)

Cada arquivo deve ter no topo **YAML** mínimo (`engine`, `schemaVersion`, `defaultSchema`) e no corpo **tabelas** com colunas (nome, tipo, nullable, descrição) e **JOINs** exemplares se útil ao modelo. Versionar o arquivo quando o banco mudar; manter `schemaVersion` alinhado no Firestore.

## Prompt e segurança

- Instruções fixas: só **SELECT**; não inventar tabelas/colunas fora do MD; dialeto igual ao `type` da fonte.
- Saída preferencial: JSON `{ "sql": "…", "assumptions": [] }` ou bloco SQL único.
- **Pós-processamento:** rejeitar comandos de escrita / multi-statement suspeito.
- Chave/API **só no servidor** (Vertex com ADC ou API key restrita). Quotas por usuário/dia.
- Log opcional `aiSuggestions`: `userId`, `dataSourceId`, `userPrompt`, `proposedSql`, `createdAt`.

## Checklist

- [ ] Endpoint: prompt + `dataSourceId` → rascunho.
- [ ] Carregar MD (truncar ou indexar se exceder contexto).
- [ ] UI: sugestão em editor + “aplicar ao relatório” + testar rascunho.

## Pronto quando

1. Fluxo: prompt → sugestão útil → editar → salvar → executar com sucesso.
2. Nenhum caminho automático “IA → produção” sem revisão.

**Depois:** Storage de imagens, Analytics avançado, RAG em schema grande — conforme demanda.
