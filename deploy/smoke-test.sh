#!/usr/bin/env bash
# Checks a running site: deploy/smoke-test.sh [address]
set -euo pipefail
base="${1:-http://127.0.0.1:8300}"

expect() {
  local code
  code=$(curl -sS --max-time 20 -o /dev/null -w '%{http_code}' "$base$2")
  if [ "$code" != "$1" ]; then
    echo "FAILED $2: expected $1, got $code" >&2
    exit 1
  fi
  echo "ok $1 ${2:0:70}"
}

for path in / /about /projects /projects/pdf-studio /sitemap.xml; do expect 200 "$path"; done
expect 404 /no-such-page

# The admin area is closed to visitors.
expect 200 /admin/login
for path in /admin /admin/apps /admin/server /admin/storage /admin/activity /admin/settings; do expect 307 "$path"; done
code=$(curl -sS --max-time 20 -o /dev/null -w '%{http_code}' -X POST -d '{}' "$base/api/agent")
[ "$code" = 401 ] || { echo "FAILED /api/agent without a token: $code" >&2; exit 1; }

# A stylesheet and a resized image, as the home page asks for them.
html=$(curl -fsS --max-time 20 "$base/")
css=$(grep -o '/_next/static/[^"]*\.css' <<< "$html" | sed -n 1p)
image=$(grep -o '/_next/image?[^" ]*' <<< "$html" | sed -n 1p | sed 's/&amp;/\&/g')
expect 200 "${css:?no stylesheet on the home page}"
expect 200 "${image:?no image on the home page}"
echo "All checks passed."
