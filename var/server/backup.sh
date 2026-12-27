#!/bin/bash
# backup.sh <name>: keeps the last 14 of every name
set -euo pipefail
umask 077
dir=/srv/tt-social/backups
file="$dir/$1-$(date +%Y%m%d-%H%M%S).sql.gz"
docker exec tt-social-postgres-1 pg_dump -U tt tt_social | gzip >"$file.part"
mv "$file.part" "$file"
ls -1t "$dir/$1"-*.sql.gz | tail -n +15 | xargs -r rm --
