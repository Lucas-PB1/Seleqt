# Identidade visual — Relato

**Ideia central:** *do SQL à página pública.* A marca são três barras ascendentes (um gráfico) em branco sobre um quadrado arredondado verde-azulado.

## Logo

- Componente: `features/shared/components/logo.tsx` (`<Logo />`, `<LogoMark />`).
- Arquivos: `app/icon.svg` (favicon), `app/apple-icon.tsx`, `app/opengraph-image.tsx`.
- Em fundo escuro use `<Logo tone="dark" />`. Área de respiro mínima: metade da altura do ícone.
- Não distorcer, não trocar a cor, não aplicar sobre fundos verde-azulados.

## Cores

| Token | Valor | Uso |
| --- | --- | --- |
| `--rs-primary` | `#0f766e` | Ação principal, destaques, barras de gráfico |
| `--rs-primary-strong` | `#115e59` | Hover da ação principal |
| `--rs-primary-soft` | `#e6f6f3` | Fundo de selos e itens ativos |
| `--rs-primary-ink` | `#0b4a45` | Texto sobre `--rs-primary-soft` (contraste AA) |
| `--rs-ink` | `#0f1b24` | Texto principal, painéis escuros |
| `--rs-ink-muted` | `#55636d` | Texto secundário |
| `--rs-page` | `#f3f6f8` | Fundo da página |

Estados: verde (sucesso), âmbar (atenção), vermelho (erro) — sempre com ícone ou texto, nunca só cor.

## Tipografia

Inter Variable (carregada localmente via `@fontsource-variable/inter`, sem depender de CDN).
Títulos 600–700 com `tracking-tight`; rótulos em caixa-alta pequena (`tracking-[0.16em]`) na cor primária.
Números em tabelas usam `tabular-nums`.

## Componentes e padrões

- Cantos: `--radius-surface` 8px (cartões), `--radius-control` 6px (botões/campos).
- Cartões: borda 1px `--rs-border`, sombra mínima; fundo branco sobre `--rs-page`.
- Celular: navegação do admin vira barra de abas inferior; linhas das tabelas viram cartões.
- Foco visível sempre (`ring` laranja). Movimento respeita `prefers-reduced-motion`.

## Tom de voz

Direto, em português do Brasil, verbos de ação ("Publicar", "Exportar CSV"). Explique o *porquê* de
bloqueios (ex.: "somente SELECT") em vez de só recusar.

> O nome "Relato" é provisório e vive em `lib/brand.ts`.
