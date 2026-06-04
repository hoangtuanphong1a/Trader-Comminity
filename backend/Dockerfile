## Multi-stage build for backend (Node.js + Prisma)
# Stage 1: install ALL deps (incl. dev) and build
FROM node:26-alpine AS build
WORKDIR /app

# Install dependencies first for better layer cache
COPY package*.json ./
COPY prisma ./prisma
RUN npm ci

COPY tsconfig.json ./
COPY src ./src

# Generate Prisma client + compile TS → dist
RUN npx prisma generate
RUN npm run build


# Stage 2: production runtime — slim image, prod deps only
FROM node:26-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

# OpenSSL is required by Prisma engines on Alpine
RUN apk add --no-cache openssl tini

# Install prod deps only
COPY package*.json ./
COPY prisma ./prisma
RUN npm ci --omit=dev && npx prisma generate && npm cache clean --force

# Copy compiled output
COPY --from=build /app/dist ./dist
# Prisma migrations are needed for `prisma migrate deploy` at boot
COPY --from=build /app/prisma ./prisma

# Uploads dir (bind-mount a volume here in compose to persist user-uploaded files)
RUN mkdir -p /app/uploads && chown -R node:node /app

USER node
EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://localhost:5000/api/health/live >/dev/null || exit 1

# tini handles PID 1 signals so SIGTERM reaches Node and triggers graceful shutdown
ENTRYPOINT ["/sbin/tini", "--"]
# Run migrations then start the server
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/index.js"]
