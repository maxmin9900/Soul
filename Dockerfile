# BuildKit mounts keep the source tree, npm cache and development dependencies
# outside runtime layers. build_ca is optional for corporate TLS proxies.
FROM node:22-alpine AS ai
RUN --mount=type=bind,source=docker/ai,target=/packages \
    --mount=type=bind,source=src/server/ai,target=/ai-src \
    --mount=type=bind,source=scripts/ai-service.mjs,target=/entry.mjs \
    --mount=type=secret,id=build_ca,target=/etc/ssl/certs/ca-certificates.crt \
    set -eu; mkdir -p /build; trap 'rm -rf /build' EXIT; \
    set -eu; cd /build; mkdir -p scripts src/server/ai /app; \
    cp /packages/package*.json .; cp /entry.mjs scripts/ai-service.mjs; cp /ai-src/*.ts src/server/ai/; \
    NODE_EXTRA_CA_CERTS=/etc/ssl/certs/ca-certificates.crt npm ci --cache=/build/cache --no-audit --no-fund; \
    ./node_modules/.bin/esbuild scripts/ai-service.mjs --bundle --platform=node --outfile=/app/ai.cjs
USER node
CMD ["node", "/app/ai.cjs"]

FROM node:22-alpine AS migrator
RUN --mount=type=bind,source=docker,target=/docker \
    --mount=type=bind,source=prisma,target=/schema \
    --mount=type=bind,source=src/lib,target=/lib-src \
    --mount=type=secret,id=build_ca,target=/etc/ssl/certs/ca-certificates.crt \
    set -eu; mkdir -p /build; trap 'rm -rf /build' EXIT; \
    VERSION=v$(cut -d. -f1,2 /etc/alpine-release); \
    printf '%s\n' "https://dl-cdn.alpinelinux.org/alpine/$VERSION/main" "https://dl-cdn.alpinelinux.org/alpine/$VERSION/community" > /build/repositories; \
    apk --repositories-file /build/repositories add --no-cache openssl; mkdir -p /app/src; cd /app; \
    cp -R /schema prisma; cp -R /lib-src src/lib; cp /docker/migrate/package*.json .; \
    sed 's/\r$//' /docker/migrate.sh > migrate.sh; \
    export NODE_EXTRA_CA_CERTS=/etc/ssl/certs/ca-certificates.crt; \
    npm ci --cache=/build/cache --no-audit --no-fund; ./node_modules/.bin/prisma generate
WORKDIR /app
ENV NODE_ENV=production
ENTRYPOINT ["sh", "migrate.sh"]

FROM node:22-alpine AS runner
RUN --mount=type=bind,target=/repo \
    --mount=type=secret,id=build_ca,target=/etc/ssl/certs/ca-certificates.crt \
    set -eu; mkdir -p /build; trap 'rm -rf /build' EXIT; \
    VERSION=v$(cut -d. -f1,2 /etc/alpine-release); \
    printf '%s\n' "https://dl-cdn.alpinelinux.org/alpine/$VERSION/main" "https://dl-cdn.alpinelinux.org/alpine/$VERSION/community" > /build/repositories; \
    apk --repositories-file /build/repositories add --no-cache libc6-compat openssl tesseract-ocr tesseract-ocr-data-eng python3 poppler-utils \
      imagemagick imagemagick-jpeg imagemagick-webp imagemagick-heic libheif-libde265 libheif-dav1d; \
    node /repo/scripts/check-image.cjs; cd /build; \
    cp -R /repo/src /repo/prisma /repo/scripts /repo/public .; \
    cp /repo/package*.json /repo/next*.ts /repo/tsconfig.json /repo/postcss.config.mjs .; \
    export NODE_EXTRA_CA_CERTS=/etc/ssl/certs/ca-certificates.crt NEXT_TELEMETRY_DISABLED=1 npm_config_cache=/build/cache; \
    export DATABASE_URL=postgresql://build:build@localhost:5432/build; \
    npm ci --include=dev --include=optional --no-audit --no-fund; \
    NODE_OPTIONS=--max-old-space-size=1024 RAYON_NUM_THREADS=1 npm run build; \
    cp -R .next/standalone /app; cp -R .next/static /app/.next/; cp -R public /app/; mkdir -p /app/.tessdata; gzip -dc public/ocr/fas.traineddata.gz > /app/.tessdata/fas.traineddata; cd /app; \
    cp /repo/scripts/read-cv.py /app/read-cv.py; printf "Hello" | python3 -I /app/read-cv.py txt | grep -q Hello; cp "$(find /usr/share -name eng.traineddata | head -1)" /app/.tessdata/eng.traineddata; node /repo/scripts/check-image.cjs --ocr; \
    chown -R node:node /app
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=5s --start-period=20s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:3000/login').then(r=>process.exit(r.ok?0:1))"
CMD ["node", "server.js"]
