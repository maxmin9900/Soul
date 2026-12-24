#!/bin/sh
# One-shot deploy step: wait for Postgres, sync the schema, and seed only when the
# database is still empty. Safe to re-run on every deploy.
set -e

echo "[soul-migrate] waiting for database…"
i=0
until node -e "
const {PrismaClient}=require('@prisma/client');
const p=new PrismaClient();
p.\$queryRaw\`SELECT 1\`.then(()=>p.\$disconnect()).then(()=>process.exit(0)).catch(()=>process.exit(1));
" 2>/dev/null; do
  i=$((i+1))
  if [ "$i" -ge 60 ]; then echo "[soul-migrate] database unreachable after 60 attempts" >&2; exit 1; fi
  sleep 2
done
echo "[soul-migrate] database is up"

echo "[soul-migrate] applying schema…"
./node_modules/.bin/prisma db push --schema=./prisma/schema.prisma --skip-generate

USERS=$(node -e "
const {PrismaClient}=require('@prisma/client');
const p=new PrismaClient();
p.user.count().then(n=>{console.log(n);return p.\$disconnect();}).catch(()=>{console.log(-1);});
")

if [ "$USERS" = "0" ]; then
  echo "[soul-migrate] empty database — seeding demo data"
  ./node_modules/.bin/tsx ./prisma/seed.ts
else
  echo "[soul-migrate] $USERS users already present — skipping seed"
  # The seed never runs twice, so demo material added in a later version would
  # never reach a server that is already populated. This adds only what is
  # missing and touches nothing else.
  ./node_modules/.bin/tsx ./prisma/topup.ts 
fi

./node_modules/.bin/prisma db execute --schema=./prisma/schema.prisma --file=./prisma/events.sql
echo "[soul-migrate] done"
