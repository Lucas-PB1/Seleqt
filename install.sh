#!/bin/sh
# Instalador do Seleqt (Docker).
#
#   curl -fsSL https://raw.githubusercontent.com/Lucas-PB1/seleqt/main/install.sh | sh
#
# Variáveis opcionais:
#   SELEQT_DIR     pasta de instalação        (padrão: ./seleqt)
#   SELEQT_REF     branch ou tag para instalar (padrão: main)
#   SELEQT_PORT    porta publicada            (padrão: 3000)
#   SELEQT_VERSION tag da imagem              (padrão: latest)
#   SELEQT_URL     URL pública da instalação  (padrão: http://localhost:$SELEQT_PORT)
set -eu

REPO="${SELEQT_REPO:-https://github.com/Lucas-PB1/seleqt.git}"
DIR="${SELEQT_DIR:-seleqt}"
REF="${SELEQT_REF:-main}"
PORT="${SELEQT_PORT:-3000}"
URL="${SELEQT_URL:-http://localhost:$PORT}"

say() { printf '\033[1m==> %s\033[0m\n' "$1"; }
die() { printf 'Erro: %s\n' "$1" >&2; exit 1; }

command -v git >/dev/null 2>&1 || die "git não encontrado. Instale o git e tente de novo."
command -v docker >/dev/null 2>&1 || die "docker não encontrado. Veja https://docs.docker.com/get-docker/"
docker compose version >/dev/null 2>&1 || die "o plugin 'docker compose' (v2) é necessário."
docker info >/dev/null 2>&1 || die "o Docker não está rodando (ou seu usuário não tem permissão)."

if [ -d "$DIR/.git" ]; then
  say "Atualizando $DIR ($REF)"
  git -C "$DIR" fetch --depth 1 origin "$REF"
  git -C "$DIR" checkout -q FETCH_HEAD
else
  say "Baixando o Seleqt ($REF) em $DIR"
  git clone --depth 1 --branch "$REF" "$REPO" "$DIR"
fi

cd "$DIR"

if [ ! -f .env ]; then
  say "Criando .env"
  secret="$(head -c 32 /dev/urandom | base64 | tr -d '\n')"
  cp .env.example .env
  # Usa um separador raro no sed porque o segredo pode conter "/" e "+".
  sed -i.bak \
    -e "s|^AUTH_SECRET=.*|AUTH_SECRET=$secret|" \
    -e "s|^AUTH_URL=.*|AUTH_URL=$URL|" \
    -e "s|^NEXT_PUBLIC_SITE_URL=.*|NEXT_PUBLIC_SITE_URL=$URL|" .env
  rm -f .env.bak
  chmod 600 .env
else
  say ".env já existe; mantendo como está"
fi

say "Baixando a imagem publicada (ghcr.io/lucas-pb1/seleqt)"
if PORT="$PORT" docker compose pull app; then
  PORT="$PORT" docker compose up -d
else
  say "Imagem indisponível; construindo localmente (demora alguns minutos)"
  PORT="$PORT" docker compose up -d --build
fi

say "Pronto! Abra $URL e crie o administrador em /setup."
cat <<MSG

Comandos úteis (dentro de $DIR):
  docker compose logs -f app      # acompanhar os logs
  docker compose restart app      # reiniciar
  docker compose down             # parar (os dados ficam no volume)
  sh install.sh                   # atualizar para a versão mais recente

Faça backup do volume 'seleqt-data' e do arquivo .env.
MSG
