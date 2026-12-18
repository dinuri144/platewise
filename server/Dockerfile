FROM node:22-bookworm-slim AS build

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN --mount=type=cache,id=cacheKey-npm-cache,target=/root/.npm npm ci --fetch-retries=5 --fetch-timeout=120000

COPY prisma ./prisma
COPY prisma.config.ts tsconfig.json ./
COPY src ./src

ENV DATABASE_URL=postgresql://build:build@localhost:5432/platewise_build
RUN npx prisma generate && npm run build

FROM node:22-bookworm-slim AS production-dependencies

WORKDIR /app

COPY package.json package-lock.json ./
RUN --mount=type=cache,id=cacheKey-npm-cache,target=/root/.npm npm ci --omit=dev --fetch-retries=5 --fetch-timeout=120000

FROM node:22-bookworm-slim AS runtime

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=5000

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates openssl \
    && rm -rf /var/lib/apt/lists/*

COPY --from=production-dependencies /app/node_modules ./node_modules
COPY --from=build /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=build /app/dist ./dist
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/prisma.config.ts ./prisma.config.ts
COPY package.json ./

RUN chown -R node:node /app
USER node

EXPOSE 5000

CMD ["node", "dist/index.js"]
