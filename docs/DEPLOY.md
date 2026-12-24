# Deploying Soul

The stack is a single Docker Compose project named **`soul`**. It is intentionally
self-contained so it cannot disturb anything else running on the same host:

| service | container | published | notes |
|---|---|---|---|
| `db` | `soul-db` | *(none)* | Postgres 16, reachable only inside `soul-net` |
| `migrate` | `soul-migrate` | *(none)* | one-shot: syncs the schema, seeds only an empty DB, then exits |
| `web` | `soul-web` | **6001** → 3000 | Next.js app (UI + server actions) |
| `api` | `soul-api` | **6002** | REST API |
| `ai` | managed by Compose | *(none)* | Internal résumé and job description service on port 6003 |

Everything lives in its own bridge network (`soul-net`) and named volume
(`soul-db-data`). Postgres publishes **no host port**, so a Postgres already
listening on the host's `5432` is untouched.

## First deploy

```bash
# on the server
mkdir -p /opt/soul && cd /opt/soul
# copy the repo here (rsync/scp/git), then:
cp .env.production.example .env
# fill in POSTGRES_PASSWORD, SESSION_SECRET, JWT_SECRET  (openssl rand -hex 32)
nano .env

docker compose -p soul up -d --build
docker compose -p soul ps
docker compose -p soul logs -f migrate   # confirm "done"
```

The app is then on `http://<host>:6001` and the API on `http://<host>:6002/health`.

## Updating

```bash
cd /opt/soul
git pull            # or re-rsync
docker compose -p soul up -d --build
```

`migrate` re-runs on every deploy: it applies schema changes and **skips seeding**
whenever the database already has users, so production data is never overwritten.

## Rollback

```bash
docker compose -p soul down          # stops Soul only; the volume survives
docker compose -p soul up -d         # brings the previous images back
```

To remove Soul entirely, including its data:

```bash
docker compose -p soul down -v
docker network rm soul-net 2>/dev/null || true
```

## Backups

```bash
docker exec soul-db pg_dump -U soul soul | gzip > soul-$(date +%F).sql.gz
# restore
gunzip -c soul-2026-01-01.sql.gz | docker exec -i soul-db psql -U soul soul
```

## Putting it behind a domain

Nginx on the host can proxy a vhost to the app without touching the other sites:

```nginx
server {
    server_name soul.example.com;
    location / {
        proxy_pass http://127.0.0.1:6001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Then `certbot --nginx -d soul.example.com`. Once a domain fronts the app, drop the
public port bindings to `127.0.0.1:6001` / `127.0.0.1:6002` in `docker-compose.yml`
so the app is only reachable through Nginx.

## Security notes

- The host firewall was **inactive** at deploy time, so ports 6001/6002 are open to
  the internet. Restrict them (ufw, or bind to `127.0.0.1` and proxy) before this
  holds real personnel data.
- The seeded demo accounts (`ceo@`, `hr@`, `dept@`, `finance@`, `emp@soul.ir`, password
  `soul1234`) must be removed or have their passwords changed before production use.
- Rotate the server's SSH password and prefer key-based auth.

## Re-seeding the demo data

The migrator seeds **only when the database has no users**. After a deploy that adds new modules
(e.g. HR Operations), re-run the seed explicitly — it wipes and recreates the whole demo dataset:

```bash
cd /opt/soul
docker compose -p soul run --rm --entrypoint sh migrate -c "./node_modules/.bin/tsx ./prisma/seed.ts"
```

Never do this on a database that holds real employee data.

## Demo accounts

All demo passwords are `soul1234`. Management: `ceo@soul.ir`, `hr@soul.ir`, `dept@soul.ir` (Tech dept
manager), `finance@soul.ir`, `emp@soul.ir` (employee). **Every seeded employee also has an account** as
`<first>.<last>@soul.ir` (e.g. `amir.jafari@soul.ir`) with role `EMPLOYEE`, so the Employee Workspace can
be shown from any seat.
