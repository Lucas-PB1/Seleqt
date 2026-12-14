# Política de segurança

O Relato guarda credenciais de bancos de dados e executa consultas SQL em nome de visitantes
públicos, então segurança é parte central do projeto.

## Como reportar uma vulnerabilidade

**Não abra uma issue pública.** Use o
[reporte privado do GitHub](https://github.com/Lucas-PB1/RelatoriosSQL/security/advisories/new)
(Security → Report a vulnerability). Inclua:

- descrição e impacto;
- passos para reproduzir (consulta, requisição ou configuração);
- versão ou commit afetado.

Respondemos em até 7 dias e buscamos publicar a correção em até 90 dias, com crédito a quem
reportou, se desejado.

## Versões suportadas

Apenas a versão mais recente recebe correções de segurança.

## Modelo de segurança (resumo)

- Só `SELECT`/`WITH` são aceitos; um tokenizador remove comentários e strings antes de validar,
  e há timeout por consulta.
- **Mesmo assim, use sempre um usuário de banco somente leitura** nas fontes de dados. O validador
  é uma segunda camada, não a primeira.
- Strings de conexão são criptografadas em repouso (derivadas de `AUTH_SECRET`): faça backup do
  volume `/data` e **não perca nem troque** o `AUTH_SECRET`.
- Senhas de usuários usam scrypt. O primeiro acesso (`/setup`) só existe enquanto não há usuários.
- Exponha o app atrás de HTTPS (proxy reverso) e defina `AUTH_URL`.

## Escopo

Relatos sobre bypass do validador de SQL, vazamento de credenciais, escalonamento de privilégios,
XSS/CSRF e SSRF são especialmente bem-vindos.
