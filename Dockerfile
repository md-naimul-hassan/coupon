# syntax=docker/dockerfile:1

# ---- Base ----
FROM node:22-alpine AS base

# Inside Docker "localhost" is the container, so src/lib/db.ts points a localhost
# DATABASE_URL at the host machine instead (same .env works on the host and in Docker).
ENV DATABASE_LOCALHOST_ALIAS=host.docker.internal

# ---- Dependencies ----
FROM base AS deps
WORKDIR /app

# Copy package files for install
COPY package.json package-lock.json ./

# Install all dependencies (including devDependencies for the build stage).
# --ignore-scripts: postinstall runs `prisma generate`, but prisma/ is not copied yet;
# the build stage generates the client. The npm cache is kept between builds.
RUN --mount=type=cache,target=/root/.npm npm ci --ignore-scripts

# ---- Build ----
FROM base AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Build the Next.js application (standalone output).
# The build reads the database to prerender pages, so it needs DATABASE_URL. Either works:
#   - Render environment variables: Render passes them as build args (ARG below). They
#     exist only in this build stage, not in the final image.
#   - A .env secret file, mounted for this step only as .env.local (Next and Prisma load
#     it; unlike .env it is not copied into the output). "_env" is the id Render gives a
#     Secret File named ".env". Local: docker build --secret id=_env,src=.env -t coupon-app .
ARG DATABASE_URL
ARG NEXT_PUBLIC_SITE_URL
ENV NEXT_TELEMETRY_DISABLED=1
RUN --mount=type=secret,id=_env,target=/app/.env.local npm run build

# ---- Production ----
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Create a non-root user for security
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

# Copy the standalone build output
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

# Default port — overridable via docker-compose or `docker run -e PORT=...`
ENV PORT=3002
ENV HOSTNAME="0.0.0.0"

EXPOSE ${PORT}

CMD ["node", "server.js"]
