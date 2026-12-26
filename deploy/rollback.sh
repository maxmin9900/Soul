#!/usr/bin/env bash
set -euo pipefail
backup="$(cd "$(dirname "$0")" && pwd)"
stamp="$(cat "$backup/stamp")"
cd /root/files2/soul
docker image inspect "soul-web:before-$stamp" >/dev/null
docker image inspect "soul-ai:before-$stamp" >/dev/null
mkdir -p "$backup/added"
while IFS= read -r path; do
  if [[ -f "$backup/before/$path" ]]; then
    cp "$backup/before/$path" "$path"
  elif [[ -f "$path" ]]; then
    mkdir -p "$backup/added/$(dirname "$path")"
    mv "$path" "$backup/added/$path"
  fi
done < "$backup/files.txt"
docker image tag "soul-ai:before-$stamp" soul-ai:latest
docker image tag "soul-web:before-$stamp" soul-web:latest
docker compose up -d --no-deps --no-build --pull never --wait --wait-timeout 180 ai web
