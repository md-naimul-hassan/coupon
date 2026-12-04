# syntax=docker/dockerfile:1.10

FROM node:24-alpine AS base
WORKDIR /app

# Dependencies (postinstall's prisma generate runs in the build stage instead).
FROM base AS deps
COPY package.json package-lock.json ./
# The npm download cache survives between builds, so later builds skip most downloads.
RUN --mount=type=cache,target=/root/.npm npm ci --ignore-scripts

# Build: prisma generate + next build. Settings come from .env, mounted as a secret
# (docker build --secret id=env,src=.env -t coupon-app .) and never stored in a layer.
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN --mount=type=secret,id=env sh docker/build.sh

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
COPY --chmod=755 docker/start.sh /usr/local/bin/start.sh
USER nextjs
EXPOSE 3002
# Healthy when the server answers and the database is reachable (see src/app/api/health).
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=3 \
    CMD wget -qO- "http://127.0.0.1:${PORT}/api/health" >/dev/null || exit 1
# server.js listens on $PORT, set at run time; start.sh points a localhost DATABASE_URL at the host.
CMD ["start.sh"]
