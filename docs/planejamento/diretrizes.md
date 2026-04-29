# Diretrizes do projeto

## Arquitetura de segurança — backend Next (BFF)

- **Todo o tráfego sensível** passa pelo **servidor Next.js** (Route Handlers, Server Actions, `server/` das features): **Firestore**, **Firebase Storage**, **outros bancos de dados** (SQL), segredos e IDs internos **nunca** são expostos ao browser de forma direta.
- O cliente só chama **rotas da própria aplicação** (`/api/...` ou Server Actions) ou URLs públicas já acordadas; **não** expor connection strings, keys Admin, `connectionRef` resolvido, SQL arbitrário editável ou documentos Firestore crus em rotas públicas.
- **Defesa em profundidade:** validar sessão no servidor em **cada** mutação ou leitura sensível; não confiar apenas em ocultar botões na UI.

---

## Sessão — NextAuth (Auth.js)

- **NextAuth** é a fonte de **controlo de sessão** (cookies **httpOnly**, CSRF, `signIn` / `signOut` / `auth()` no servidor).
- **Google:** Firebase Auth no browser gera ID token; o backend valida com Firebase Admin e cria a sessão NextAuth.
- **E-mail e senha:** provider **Credentials** (ou fluxo equivalente) com **validação só no servidor**; quando integrado com Firebase, usar padrão que **não** coloque service account no cliente (ex.: verificação controlada no backend ou troca segura de credenciais → sessão NextAuth, conforme implementação da fase 1).
- O objeto de sessão pode incluir **`user.id`** alinhado ao **UID Firebase** (ou outro identificador estável) **após** validação no servidor, para paths em Storage/Firestore.
- Variáveis mínimas: ver [`.env.example`](../../.env.example) (`AUTH_SECRET`, `AUTH_URL`, etc.).
- A dependência **`next-auth` (Auth.js v5)** já está no `package.json`; na **fase 1** implementam-se `auth.ts`, rota de handlers e providers (ver [fase-01-login.md](./fases/fase-01-login.md)).

**Firebase Admin** continua no **servidor** para aceder a Firestore/Storage e para operações privilegiadas; **não** substitui o NextAuth na gestão de sessão do utilizador na app.

---

## Firebase (dados e ficheiros)

### Firestore e Storage

- **Firestore:** metadados de relatórios, fontes de dados (sem credenciais), perfil de utilizador (`users/{uid}`, `avatarStoragePath`, etc.). Leituras/escritas privilegiadas via **Admin SDK** nas rotas servidor, com autorização baseada na **sessão NextAuth** (`auth()`).
- **Storage — imagem do utilizador (avatar):** path sugerido `users/{uid}/profile/avatar.{ext}`; upload validado no **servidor** (MIME, tamanho); regras do Storage a restringir escrita ao prefixo do próprio utilizador; leitura conforme política (URL assinada ou regra autenticada).

### Autenticação Firebase (quando usada)

- Se mantiver **Firebase Authentication** para passwords ou ligação a contas existentes, usar **só** como peça da **validação no servidor** ou troca de token, **sem** expor rotas genéricas que devolvam dados sensíveis; a **sessão exposta ao browser** é a do **NextAuth**.

---

## Qualidade de código

### Clean Code

- Nomes que revelam intenção; funções pequenas e com um propósito claro; evitar “números mágicos” sem constante; comentários só onde o “porquê” não for óbvio.

### DRY (Don’t Repeat Yourself)

- Extrair lógica repetida para funções, hooks ou módulos partilhados dentro da feature ou em `lib/` quando for transversal. Não duplicar strings de negócio críticas.

### SOLID (pragmático em React/Next)

- **S** — componentes/módulos com responsabilidade única.
- **O** — estender comportamento com composição/props em vez de editar núcleos instáveis.
- **L** — contratos de tipos/interfaces coerentes entre implementações.
- **I** — props e APIs enxutos; evitar “god props”.
- **D** — depender de abstrações (ex.: `ReportRepository`) nas camadas superiores, não de detalhes de Firestore/SQL diretos na UI.

---

## Feature pattern

Cada capacidade do produto vive num **módulo de feature** coeso, com fronteira clara:

```
features/<nome-da-feature>/
  components/     # UI específica da feature
  hooks/
  lib/            # regras puras, mapeamentos, validação
  server/         # ações servidor: auth(), Admin, SQL — sem expor segredos à UI
  types.ts
  index.ts        # API pública da feature (o resto importa daqui)
```

- Rotas em `app/` **orquestram** e importam desde `features/<nome>/index.ts` (ou `@/features/...`).
- **Chamadas a dados:** UI → Server Action ou `fetch('/api/...')` → código em `server/` que usa `auth()` + Firebase Admin / drivers SQL.

---

## Ferramentas — ESLint, Prettier e imports (Trivago)

- **ESLint:** `eslint-config-next` + **`eslint-config-prettier`** no fim da config.
- **Prettier:** `pnpm format` / `pnpm format:check`.
- **Imports:** **`@trivago/prettier-plugin-sort-imports`**.

Regras operacionais:

- Correr **Prettier** antes de commit ou “format on save”.
- Correr **`pnpm lint`** no CI e localmente.
- Não desativar regras do ESLint em bloco salvo exceção documentada.

---

## Testes — Vitest (inclui UX/UI)

### Cobertura **por ficheiro**

- `pnpm test:coverage` gera relatórios com métricas **por ficheiro**:
  - **Consola:** tabela `File | % Stmts | …` (text + text-summary).
  - **`coverage/index.html`:** relatório navegável por ficheiro.
  - **`coverage/coverage-final.json`:** máquina-legível com entrada **por path** (CI, dashboards).
  - **`coverage/lcov.info`:** integração com editores e serviços de cobertura.
- Manter ficheiros de produção (`app/`, `features/`, `lib/`) dentro do `include` de cobertura; excluir apenas testes e configs.

### UX / UI nos testes

- **Testing Library** orientada ao **utilizador:** preferir **`getByRole`**, **`getByLabelText`**, **`getByText`** (queries acessíveis) em vez de `container.querySelector` frágil.
- **`@testing-library/user-event`** para fluxos reais (**clique**, **teclado**, **preenche formulário**), não só `fireEvent` solto.
- Cobrir **estados de interface:** carregamento, sucesso, erro, lista vazia, validação de formulário.
- Componentes críticos (login, relatórios, landing): testes que reflitam **fluxos** principais, não só snapshot estático.
- **Acessibilidade (opcional e recomendado em ecrãs críticos):** considerar `vitest-axe` ou `@axe-core/react` em testes de integração de componentes chave.

### Geral

- **Runner:** Vitest (`pnpm test`, `pnpm test:watch`, `pnpm test:coverage`).
- **Ambiente:** `jsdom` para componentes; lógica pura em `lib/` testada sem DOM quando possível.
- **Ficheiros:** `*.test.ts` / `*.test.tsx` junto do código ou na feature.
- **Next.js:** `vi.mock` de `next/image`, `next/font/google`, `next/navigation`, etc., quando necessário.
- **CI:** falhar se `pnpm test` ou `pnpm test:coverage` falhar.

Cada **feature** deve incluir testes da API pública da feature e dos fluxos de UI relevantes.

---

## Resumo rápido

| Tema          | Decisão                                                               |
| ------------- | --------------------------------------------------------------------- |
| Sessão        | **NextAuth (Auth.js)** — cookies httpOnly, `auth()` no servidor       |
| Dados / SQL   | Só via **backend Next** (BFF); sem expor segredos ou rotas internas   |
| Firebase      | **Admin + regras** no servidor para Firestore/Storage; cliente mínimo |
| Login UX      | Google via Firebase Auth + e-mail/senha; sessão final em NextAuth     |
| Avatar        | Firebase Storage + metadados no Firestore                             |
| Código        | Clean Code, DRY, SOLID (pragmático)                                   |
| Organização   | Feature pattern sob `features/<nome>/`                                |
| Lint / format | ESLint + Prettier + `@trivago/prettier-plugin-sort-imports`           |
| Testes        | Vitest + Testing Library; cobertura **por ficheiro**; foco UX/UI      |
