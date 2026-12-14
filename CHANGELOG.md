# Changelog

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e
[Versionamento Semântico](https://semver.org/lang/pt-BR/).

## [0.1.0] - 2026-12-14

Primeira versão auto-hospedável.

### Adicionado

- Armazenamento em **SQLite** e login local (e-mail e senha, scrypt); primeiro acesso em `/setup`.
- Gestão de usuários em `/admin/users`.
- `Dockerfile`, `docker-compose.yml`, endpoint `/api/health`.
- Conector **SQL Server**, presets de provedores (Supabase, Neon, Aurora, Azure SQL…).
- Gráfico de barras automático, exportação CSV, busca e ordenação, duplicar relatório.
- Detecção automática de parâmetros `:nome` e modo "Corrigir com IA".
- CI, licença AGPL-3.0 e documentos da comunidade.

### Alterado

- Nova identidade visual e nome provisório **Relato**.
- Layout mobile (barra inferior, tabelas em cartões).

### Removido

- Firebase (Auth e Firestore) e a lista `ADMIN_EMAIL_ALLOWLIST`.

### Corrigido

- Bypass do validador de SQL com `--` dentro de strings.
- Datas exibidas com um dia a menos; timeout de consultas MySQL.
