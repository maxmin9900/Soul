#!/bin/sh
set -eu
cd "$(dirname "$0")"
umask 077
if [ ! -e .env ]; then
  sed -e "s/^POSTGRES_PASSWORD=change-me/POSTGRES_PASSWORD=$(openssl rand -hex 32)/" \
      -e "s/^SESSION_SECRET=change-me/SESSION_SECRET=$(openssl rand -hex 32)/" \
      -e "s/^JWT_SECRET=change-me/JWT_SECRET=$(openssl rand -hex 32)/" .env.production.example > .env
fi
if grep -Eq '^(POSTGRES_PASSWORD|SESSION_SECRET|JWT_SECRET)=change-me$' .env; then
  echo 'Replace the sample passwords in .env' >&2
  exit 1
fi
docker compose up -d --build --wait --wait-timeout 240
echo 'Soul is ready at http://localhost:6001'
