# Soul REST API

A standalone HTTP API over the same PostgreSQL database the Next.js app uses, so other
systems — job portals, an HRIS, internal tooling — can read and drive the hiring domain
without going through the UI. It enforces the **same permission matrix and business
rules** as the web app (see `docs/SPEC.md`).

Runs on **port 6002**. The web app runs on 6001. Both share one database.

## Environment

| var | required | default | meaning |
|---|---|---|---|
| `DATABASE_URL` | ✅ | — | Postgres connection string |
| `JWT_SECRET` | ✅ | — | signs login tokens (HS256, 12h) |
| `PORT` | | `6002` | listen port |
| `API_KEYS` | | *(empty)* | comma-separated machine keys; empty disables key auth |
| `CORS_ORIGINS` | | `*` | comma-separated allowed browser origins |

## Running locally

```bash
cd api
npm install                     # postinstall runs `prisma generate`
export DATABASE_URL="postgresql://soul:devpass@localhost:5432/soul?schema=public"
export JWT_SECRET="dev-secret"
npm run dev                     # tsx watch
```

`npm run build` runs `scripts/check-schema.mjs` first, which **fails the build if
`api/prisma/schema.prisma` has drifted from the root `prisma/schema.prisma`**. When you
change the root schema, copy it across and rebuild.

Docker image (build from the **repo root**, not from `api/`):

```bash
docker build -f api/Dockerfile -t soul-api:latest .
```

## Authentication

Every route except `/health` requires `Authorization: Bearer <token>`, where the token is
either a **user JWT** or a **machine API key**.

```bash
# user token — same credentials as the web app
curl -s localhost:6002/v1/auth/login \
  -H 'content-type: application/json' \
  -d '{"email":"hr@soul.ir","password":"soul1234"}'
# → {"token":"eyJ…","user":{"id":"…","name":"مریم احمدی","role":"HR_MANAGER"}}
```

A `DEPARTMENT_MANAGER` token is scoped to its own department: reads outside it return
`403`, exactly as in the UI.

## Endpoints

All under `/v1`. Lists return `{data, page, pageSize, total}`; errors return
`{error:{code,message}}` with a matching HTTP status (400/401/403/404/409/422/500).

### Meta
| method | path | notes |
|---|---|---|
| `GET` | `/health` | unauthenticated; `{ok, version, db}` |
| `GET` | `/v1/openapi.json` | OpenAPI 3.1 document |
| `GET` | `/v1/stats` | the aggregates the dashboards show |

### Organization
| method | path | filters |
|---|---|---|
| `GET` | `/v1/departments` | |
| `GET` | `/v1/departments/:id` | |
| `GET` | `/v1/teams` | `departmentId` |
| `GET` | `/v1/positions` | `status`, `departmentId`, `teamId`, `q`, `page`, `pageSize` |
| `GET` | `/v1/positions/:id` | |
| `GET` | `/v1/employees` | `departmentId`, `q` |
| `GET` | `/v1/employees/:id` | |

### Talent acquisition
| method | path | notes |
|---|---|---|
| `GET` | `/v1/hiring-requests` | `status`, `stage`, `departmentId` |
| `GET` | `/v1/hiring-requests/:id` | includes history + activity |
| `POST` | `/v1/positions/:id/hiring-requests` | starts hiring — one active request per position, snapshots the position, applies the approval matrix, sets the position to `HIRING` |
| `POST` | `/v1/hiring-requests/:id/approve` | `{as:"HR"\|"FINANCE", note?}` |
| `POST` | `/v1/hiring-requests/:id/reject` | `{as:"HR"\|"FINANCE", note?}` |
| `GET` | `/v1/candidates` | `positionId`, `stage`, `minAiScore`, `source` |
| `GET` | `/v1/candidates/:id` | |
| `POST` | `/v1/candidates` | **inbound applications** — see below |
| `PATCH` | `/v1/candidates/:id/stage` | honours the transition rules |
| `GET` | `/v1/interviews` | `candidateId`, `positionId` |
| `GET` | `/v1/offers` | `candidateId` |

### Inbound applications

This is the endpoint a real JobVision / Jobinja / IranTalent / LinkedIn integration
calls. The position must have a **published** job description, and the candidate lands
directly in that position's pipeline (SPEC Epic 02, Rule-10).

```bash
curl -s localhost:6002/v1/candidates \
  -H "authorization: Bearer $TOKEN" \
  -H 'content-type: application/json' \
  -d '{
        "positionId": "…",
        "fullName": "زهرا کریمی",
        "email": "zahra@example.com",
        "city": "تهران",
        "source": "JOBVISION",
        "resumeText": "۴ سال تجربه Node.js …",
        "yearsExperience": 4
      }'
```

## Notes

- Writes emit the same `Activity`, `RequestHistory` and `AuditLog` rows the UI does, so
  the dashboards and the audit trail stay correct no matter which door a change came in.
- Resume text, passwords and secrets are never logged.
