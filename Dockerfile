# syntax=docker/dockerfile:1.10

FROM node:24-alpine AS base
WORKDIR /app

# Dependencies (postinstall's prisma generate runs in the build stage instead).
FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts

# Build: prisma generate + next build. The build reads the catalogue to prerender pages,
# so DATABASE_URL is mounted as a secret and never stored in an image layer.
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ARG NEXT_PUBLIC_SITE_URL
ENV NEXT_TELEMETRY_DISABLED=1
RUN --mount=type=secret,id=database_url,env=DATABASE_URL \
    if [ -z "$NEXT_PUBLIC_SITE_URL" ]; then unset NEXT_PUBLIC_SITE_URL; fi; \
    npm run build

# Runtime: the standalone server only.
FROM base AS runner
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3002
RUN addgroup -S nodejs -g 1001 && adduser -S nextjs -u 1001 -G nodejs
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
USER nextjs
EXPOSE 3002
# server.js listens on $PORT, set at run time.
CMD ["node", "server.js"]
