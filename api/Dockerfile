# Build from repository root. Only production modules and compiled code survive.
FROM node:22-alpine
WORKDIR /app/api
RUN --mount=type=secret,id=build_ca,target=/etc/ssl/certs/ca-certificates.crt \
    --mount=type=bind,target=/repo \
    --mount=type=tmpfs,target=/build \
    set -eu; apk add --no-cache openssl; \
    export NODE_EXTRA_CA_CERTS=/etc/ssl/certs/ca-certificates.crt npm_config_cache=/build/cache; \
    mkdir /build/prisma; cp /repo/prisma/schema.prisma /build/prisma/; \
    cp -R /repo/api /build/api; cd /build/api; \
    npm ci --no-audit --no-fund; npm run build; \
    npm prune --omit=dev --ignore-scripts --no-audit --no-fund; \
    cp -R node_modules dist prisma package.json /app/api/; chmod -R a+rX /app/api
ENV NODE_ENV=production PORT=6002
USER node
EXPOSE 6002
HEALTHCHECK --interval=10s --timeout=5s --start-period=15s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:6002/health').then(r=>process.exit(r.ok?0:1))"
CMD ["node", "dist/index.js"]
