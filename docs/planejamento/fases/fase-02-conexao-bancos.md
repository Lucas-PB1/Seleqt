# Fase 2 — Conexão aos bancos

## Objetivo

Cadastrar **fontes de dados** (`dataSources`): metadados no **Firestore**; host, utilizador e senha **só no servidor** (env ou Secret Manager) resolvidos por `connectionRef`. **Testar conexão** com query mínima (`SELECT 1` ou equivalente).

Todas as rotas de gestão e teste de fontes devem exigir **`auth()` (NextAuth)** no servidor; **não** expor `connectionRef` resolvido nem strings de ligação na resposta JSON.

**Pré-requisito:** [fase-01-login.md](./fase-01-login.md).

## Fora desta fase

Relatório completo com SQL arbitrário (fase 3), landing, Gemini.

## Firestore — `dataSources/{id}` (mínimo)

| Campo                             | Notas                                                          |
| --------------------------------- | -------------------------------------------------------------- |
| `name`                            | Nome exibido                                                   |
| `type`                            | Ex.: `postgres`, `mysql`, `mssql`                              |
| `connectionRef`                   | ID para mapear segredo no servidor (não é a connection string) |
| `schemaDocPath` / `schemaVersion` | Opcional nesta fase; necessário para Gemini depois             |

Nunca gravar senha ou URL com credencial no Firestore.

## Política

- Timeout curto no teste de conexão.
- Erro ao cliente **genérico**; detalhes só em log servidor.

## Checklist

- [ ] CRUD protegido de fontes.
- [ ] `connectionRef` → credenciais no servidor.
- [ ] Driver + pool (ou conexão única) por tipo.
- [ ] Rota `…/test` só executa leitura mínima.

## Pronto quando

1. Uma fonte cadastrada e teste OK a partir do host da API.
2. Credenciais nunca retornadas na API.

**Próximo:** [fase-03-sql-execucao-admin.md](./fase-03-sql-execucao-admin.md)
