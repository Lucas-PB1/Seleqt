# Fase 1 — Login e sessão

## Objetivo

**Área admin** com **sessão controlada por NextAuth (Auth.js v5)** — cookies **httpOnly**, `signIn` / `signOut` / **`auth()`** nas rotas servidor. Login **Google via Firebase Auth** (ID token validado no backend com Firebase Admin) e **e-mail + senha** (Credentials; validação **só no backend**).

**Firebase:** **Admin SDK** no servidor para **Firestore** (ex.: `users/{uid}`) e **Storage** (avatar); **nenhuma** rota pública da app deve expor dados sensíveis ou segredos. O cliente fala **apenas** com o **backend Next** (Server Actions / `app/api/...`).

**Diretrizes:** [../diretrizes.md](../diretrizes.md) · Variáveis: [`.env.example`](../../.env.example).

## Fora desta fase

Bancos de relatórios, SQL, landing pública, Gemini.

## Arquitetura mínima

1. Utilizador inicia sessão via **Firebase Auth** para Google ou Credentials para e-mail/senha; a sessão final da app é **NextAuth**.
2. Rotas protegidas usam **`await auth()`**; sem sessão → redirecionar ou 401 nas APIs.
3. Operações em Firestore/Storage (avatar, perfil) executam-se em **Server Actions** ou Route Handlers que chamam **Firebase Admin** com o `user.id` (ou UID mapeado) da sessão.

## Notas técnicas

- `AUTH_SECRET`, `AUTH_URL`, `NEXT_PUBLIC_FIREBASE_*` e credenciais Firebase Admin em env (ver `.env.example`).
- Service account / credenciais Firebase Admin: **só servidor**; nunca no bundle cliente.
- Upload de avatar: validar MIME e tamanho no servidor; path `users/{uid}/profile/…`; atualizar `avatarStoragePath` no Firestore via Admin.

## Checklist

- [ ] Instalar e configurar **NextAuth** (`handlers`, `auth`, rota `app/api/auth/[...nextauth]` ou equivalente App Router).
- [ ] Login **Google via Firebase Auth** + fluxo **e-mail/senha** (Credentials ou estratégia segura documentada).
- [ ] **Middleware** ou layout protegido do admin com verificação de sessão.
- [ ] Firebase Admin inicializado só no servidor; CRUD de perfil/avatar **sem** expor Firestore ao cliente diretamente.
- [ ] Testes de **UX** (login, erro de credenciais, logout) com Testing Library + `user-event`.
- [ ] `pnpm test:coverage` com cobertura nos ficheiros da feature de auth.

## Pronto quando

1. Sessão NextAuth estável (login/logout); cookie httpOnly em uso.
2. Nenhum segredo ou rota interna sensível vazada ao cliente.
3. Avatar e metadados de utilizador passam pelo servidor.

**Próximo:** [fase-02-conexao-bancos.md](./fase-02-conexao-bancos.md)
