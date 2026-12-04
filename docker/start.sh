#!/bin/sh
# Container entrypoint. Lets the image run with the same .env used on the host:
#   docker run -d --name coupon-app --env-file .env -p 3002:3002 coupon-app
# Inside a container "localhost" is the container itself, so a database on the host
# (localhost / 127.0.0.1) is reached through host.docker.internal instead.
set -e

if [ -n "$DATABASE_URL" ]; then
  DATABASE_URL=$(printf '%s' "$DATABASE_URL" | sed -E 's#@(localhost|127\.0\.0\.1)([:/])#@host.docker.internal\2#')
  export DATABASE_URL
fi

exec node server.js
