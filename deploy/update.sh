#!/usr/bin/env bash
# Upgrade the web and internal AI services of an existing Soul installation.
set -Eeuo pipefail
umask 077
release="$(cd "$(dirname "$0")/.." && pwd -P)"
grep -qx -- '-- SOUL_ATS_07' "$release/prisma/events.sql"
grep -qx -- '-- SOUL_ATS_09' "$release/prisma/events.sql"
grep -qx -- '-- SOUL_ATS_08' "$release/prisma/events.sql"
grep -qx -- '-- SOUL_LIVE_SYNC_V1' "$release/prisma/events.sql"
project=/root/files2/soul
cd "$project"
[[ "$release" != "$(pwd -P)" && -s .env && -f docker-compose.yml && -s Dockerfile ]] || { echo "Extract to a separate directory and keep the existing installation."; exit 1; }
[[ $# == 1 && ( $1 == --check || $1 == --apply ) ]] || { echo 'Usage: bash update.sh --check | --apply'; exit 2; }
for cmd in docker python3 curl flock; do command -v "$cmd" >/dev/null; done
exec 8<"$project"
flock -n 8 || { echo 'A Soul update is already running.'; exit 1; }
docker compose config -q
[[ "$(docker inspect soul-web --format '{{index .Config.Labels "com.docker.compose.service"}} {{.Config.Image}}')" == "web soul-web:latest" ]] || { echo "Expected existing soul-web using soul-web:latest"; exit 1; }
old="$(docker inspect soul-web --format '{{.Image}}')"
ai_container="$(docker compose ps -q ai)"
[[ -n "$ai_container" ]] || { echo "Expected a running local AI service."; exit 1; }
ai_name="$(docker inspect "$ai_container" --format '{{.Config.Image}}')"
[[ "$ai_name" == soul-ai || "$ai_name" == soul-ai:latest ]] || { echo "Unexpected AI image. Stopping."; exit 1; }
old_ai="$(docker inspect "$ai_container" --format '{{.Image}}')"
docker buildx inspect soul-builder | grep -E '^Driver:[[:space:]]+docker-container' >/dev/null || { echo "Dedicated soul-builder is required."; exit 1; }
limits="$(docker inspect buildx_buildkit_soul-builder0 --format '{{.HostConfig.Memory}} {{.HostConfig.MemorySwap}}')"
read -r ram total <<<"$limits"
echo "soul-builder limits in bytes (RAM, RAM + swap): $ram $total"
(( ram > 0 && ram <= 1610612736 && total > ram )) || { echo "Check builder RAM and swap limits before building on this shared host."; exit 1; }
swapon --show
df -h .
python3 "$release/deploy/prepare.py" "$project"
python3 "$release/deploy/verify.py" "$project"
echo 'Preflight OK. Upgrade installs talent discovery and the resume bank, synchronizes linked labels, adds exit tracking fields and any missing review, skills and AI tables and replaces web and ai. Compose and .env stay unchanged.'
if [[ $1 == --check ]]; then exit 0; fi
stamp="$(date -u +%Y%m%d-%H%M%S)"
backup="/root/files2/soul-backup-$stamp"
mkdir -m 700 "$backup"
mkdir "$backup/before"
cp "$release/deploy/"{files.txt,rollback.sh} "$backup/"
printf '%s\n' "$stamp" > "$backup/stamp"
mapfile -t files < "$backup/files.txt"
for path in "${files[@]}"; do
  if [[ -f "$path" ]]; then cp -p --parents -- "$path" "$backup/before"; fi
done
# Snapshot to detect concurrent edits while the candidate is built.
fingerprint() { tar -cf - src scripts prisma Dockerfile next.config.ts package.json package-lock.json docker-compose.yml .env | sha256sum; }
before="$(fingerprint)"
echo "Building isolated candidate. Log: $backup/build.log"
docker buildx build --builder soul-builder --target ai --tag "soul-ai:release-$stamp" --load --progress=plain "$release" 2>&1 | tee "$backup/ai-build.log"
docker buildx build --builder soul-builder --target runner --tag "soul-web:release-$stamp" --load --progress=plain "$release" 2>&1 | tee "$backup/build.log"
python3 "$release/deploy/prepare.py" "$project"
python3 "$release/deploy/verify.py" "$project"
[[ "$(fingerprint)" == "$before" && "$(docker inspect soul-web --format '{{.Image}}')" == "$old" ]] || { echo "Source or active version changed. Stopped."; exit 1; }
[[ "$(docker compose ps -q ai)" == "$ai_container" && "$(docker inspect "$ai_container" --format '{{.Image}}')" == "$old_ai" ]]
# Add schema and reconcile linked display labels without reseeding.
docker compose exec -T db sh -ec 'exec psql -X -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < "$release/prisma/growth.sql"
docker compose exec -T db sh -ec 'exec psql -X -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < "$release/prisma/skills.sql"
docker compose exec -T db sh -ec 'exec psql -X -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < "$release/prisma/ai-core.sql"
sed -n '/^CREATE OR REPLACE FUNCTION soul_talent_event()/,/^END \$\$;/p; /^-- SOUL_LIVE_SYNC_V1/,$p' "$release/prisma/events.sql" | docker compose exec -T db sh -ec 'exec psql -X -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
docker image tag "$old_ai" "soul-ai:before-$stamp"
docker image tag "$old" "soul-web:before-$stamp"
echo "Rollback command: bash $backup/rollback.sh"
recover() {
  trap - ERR INT TERM HUP
  echo "Update failed. Restoring previous web and AI versions."
  bash "$backup/rollback.sh"
  exit 1
}
trap recover ERR INT TERM HUP
for path in "${files[@]}"; do
  mkdir -p "$(dirname "$path")"
  cp -- "$release/$path" "$path"
done
docker image tag "soul-ai:release-$stamp" soul-ai:latest
docker image tag "soul-web:release-$stamp" soul-web:latest
docker compose up -d --no-deps --no-build --pull never --wait --wait-timeout 180 ai web
[[ "$(docker inspect soul-web --format '{{.Image}}')" == "$(docker image inspect "soul-web:release-$stamp" --format '{{.Id}}')" ]]
[[ "$(docker inspect "$(docker compose ps -q ai)" --format '{{.Image}}')" == "$(docker image inspect "soul-ai:release-$stamp" --format '{{.Id}}')" ]]
base=http://127.0.0.1:6001
curl -fsS --max-time 15 "$base/login" -o /dev/null
test "$(curl -sS --max-time 15 -o /dev/null -w '%{http_code}' -X POST "$base/api/profile")" = 403
test "$(curl -sS --max-time 15 -o /dev/null -w '%{http_code}' -X POST "$base/api/discover")" = 403
test "$(curl -sS --max-time 15 -o /dev/null -w '%{http_code}' -X POST "$base/api/ai")" = 403
curl -fsS --max-time 20 "$base/" -o "$backup/landing.html"
grep -q "public-header" "$backup/landing.html"
trap - ERR INT TERM HUP
echo "Soul web and AI updated. Rollback: bash $backup/rollback.sh"
