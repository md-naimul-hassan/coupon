#!/bin/sh
# Build step. Reads DATABASE_URL and NEXT_PUBLIC_SITE_URL from the .env passed as a build
# secret (docker build --secret id=env,src=.env ...), so it never lands in an image layer.
# The build reads the catalogue to prerender pages, so it needs the database.
set -e

envfile=/run/secrets/env
get() {
  [ -f "$envfile" ] || return 0
  grep -E "^$1=" "$envfile" | tail -n 1 | cut -d= -f2- | sed -E "s/^\"(.*)\"\$/\\1/; s/^'(.*)'\$/\\1/"
}

DATABASE_URL=${DATABASE_URL:-$(get DATABASE_URL)}
NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL:-$(get NEXT_PUBLIC_SITE_URL)}

if [ -z "$DATABASE_URL" ]; then
  echo "DATABASE_URL is missing. Build with: docker build --secret id=env,src=.env -t coupon-app ." >&2
  exit 1
fi

# During the build "localhost" is the build container, so reach a host database via host.docker.internal.
DATABASE_URL=$(printf '%s' "$DATABASE_URL" | sed -E 's#@(localhost|127\.0\.0\.1)([:/])#@host.docker.internal\2#')
export DATABASE_URL
if [ -n "$NEXT_PUBLIC_SITE_URL" ]; then export NEXT_PUBLIC_SITE_URL; else unset NEXT_PUBLIC_SITE_URL; fi

npm run build
