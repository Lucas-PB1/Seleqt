#!/bin/sh
# Prepara o volume de dados e, se AUTH_SECRET não foi informado, gera um segredo
# aleatório na primeira execução e o reaproveita nas próximas (fica em /data).
set -e

mkdir -p /data

if [ -z "$AUTH_SECRET" ]; then
  secret_file=/data/.auth_secret

  if [ ! -f "$secret_file" ]; then
    head -c 32 /dev/urandom | base64 > "$secret_file"
    chmod 600 "$secret_file"
    echo "[entrypoint] AUTH_SECRET gerado em $secret_file (faça backup do volume /data)."
  fi

  AUTH_SECRET="$(cat "$secret_file")"
  export AUTH_SECRET
fi

exec "$@"
