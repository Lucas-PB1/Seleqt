# Identidade visual — Relatórios SQL

**Ideia central:** *do SQL à página pública.* A marca é uma tabela de resultados com uma linha
confirmada (o check): dados que foram revisados e publicados.

## Logo

- Componente: `features/shared/components/logo.tsx` (`<Logo />`, `<LogoMark />`).
- Arquivos: `app/icon.svg` (favicon), `app/apple-icon.tsx`, `app/opengraph-image.tsx`.
- Em fundo escuro use `<Logo tone="dark" />`. Área de respiro mínima: metade da altura do ícone.
- Não distorcer, não trocar o laranja, não aplicar sobre fundos laranja.

## Cores

| Token | Valor | Uso |
| --- | --- | --- |
| `--hd-orange` | `#f37720` | Ação principal, destaques, barras de gráfico |
| `--hd-orange-strong` | `#d95f0d` | Hover da ação principal |
| `--hd-orange-soft` | `#fff0e6` | Fundo de selos e itens ativos |
| `--hd-orange-ink` | `#8d3500` | Texto sobre `orange-soft` (contraste AA) |
| `--hd-ink` | `#1b2528` | Texto principal, painéis escuros |
| `--hd-ink-muted` | `#5d6a6e` | Texto secundário |
| `--hd-page` | `#eef2f3` | Fundo da página |

Estados: verde (sucesso), âmbar (atenção), vermelho (erro) — sempre com ícone ou texto, nunca só cor.

## Tipografia

Inter Variable (carregada localmente via `@fontsource-variable/inter`, sem depender de CDN).
Títulos 600–700 com `tracking-tight`; rótulos em caixa-alta pequena (`tracking-[0.16em]`) em laranja.
Números em tabelas usam `tabular-nums`.

## Componentes e padrões

- Cantos: `--radius-surface` 8px (cartões), `--radius-control` 6px (botões/campos).
- Cartões: borda 1px `--hd-border`, sombra mínima; fundo branco sobre `--hd-page`.
- Celular: navegação do admin vira barra de abas inferior; linhas das tabelas viram cartões.
- Foco visível sempre (`ring` laranja). Movimento respeita `prefers-reduced-motion`.

## Tom de voz

Direto, em português do Brasil, verbos de ação ("Publicar", "Exportar CSV"). Explique o *porquê* de
bloqueios (ex.: "somente SELECT") em vez de só recusar.
