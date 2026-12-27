#!/bin/bash
# Puts the newest commit of the "production" branch online. GitHub only moves
# that branch when every check passed. A version that doesn't answer is taken
# back, and not tried again until there is a newer one.
set -euo pipefail
root=/srv/tt-social
branch=production
exec 9>"$root/deploy.lock"
flock -n 9 || exit 0

cd "$root/repo"
git fetch -q --prune origin
sha=$(git rev-parse --verify -q "origin/$branch") || exit 0
live=$(basename "$(readlink "$root/current" 2>/dev/null || true)")
[ "$sha" = "$live" ] && exit 0
[ "$sha" = "$(cat "$root/failed" 2>/dev/null || true)" ] && exit 0

echo "New version $sha"
new="$root/releases/$sha"
fail() {
  echo "Version $sha failed: $1"
  echo "$sha" >"$root/failed"
  exit 1
}

rm -rf "$new"
mkdir -p "$new"
git archive "$sha" | tar -x -C "$new"
cd "$new"
ln -s "$root/env" .env
export CI=true
pnpm install --frozen-lockfile >"$root/deploy.log" 2>&1 || fail install
build() {
  NODE_OPTIONS=--max-old-space-size=4096 NEXT_TELEMETRY_DISABLED=1 \
    node_modules/.bin/dotenv -e "$root/env" -- \
    pnpm --filter "./apps/$1" run build >"$root/build-$1.log" 2>&1
}
build backend &
backend=$!
build orchestrator &
orchestrator=$!
wait $backend || fail "build backend"
wait $orchestrator || fail "build orchestrator"
# alone, it needs the most memory
build frontend || fail "build frontend"
# the build cache is not needed to run
rm -rf apps/frontend/.next/cache

sudo /usr/local/lib/tt-social/backup.sh deploy
# refuses a change that would lose data
pnpm run prisma-db-push >>"$root/deploy.log" 2>&1 || fail database

start() {
  ln -sfn "$1" "$root/current.new"
  mv -T "$root/current.new" "$root/current"
  sudo systemctl restart tt-backend tt-orchestrator tt-frontend
}
healthy() {
  for _ in $(seq 60); do
    if curl -fsS -o /dev/null -m 5 http://127.0.0.1:13100/auth/can-register &&
      curl -fsS -o /dev/null -m 5 http://127.0.0.1:14200/auth/login &&
      systemctl is-active -q tt-orchestrator; then
      return 0
    fi
    sleep 5
  done 2>/dev/null
  return 1
}

start "$new"
if ! healthy; then
  if [ -n "$live" ] && [ -d "$root/releases/$live" ]; then
    echo "Back to $live"
    start "$root/releases/$live"
  fi
  fail "it does not answer"
fi
rm -f "$root/failed"
echo "Online: $sha"

# keep this one and the two before it
ls -1dt "$root"/releases/*/ | tail -n +4 | xargs -r rm -rf --
