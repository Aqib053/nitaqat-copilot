#!/usr/bin/env bash
# Applies the migrations to a throwaway local Postgres cluster and runs the RLS
# tests. Needs initdb, pg_ctl and psql (15 or newer) on PATH.
set -euo pipefail
cd "$(dirname "$0")/.."

# Short path: Unix socket paths are limited to about 100 bytes.
dir="$(mktemp -d /tmp/rls.XXXXXX)"
trap 'pg_ctl -D "$dir/data" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$dir"' EXIT

export LC_ALL=C
initdb -D "$dir/data" -U postgres --auth=trust -E UTF8 >/dev/null
pg_ctl -D "$dir/data" -l "$dir/log" -o "-k $dir -c listen_addresses=''" -w start >/dev/null

sql() { psql -q -h "$dir" -U postgres -d postgres -v ON_ERROR_STOP=1 "$@"; }

sql -f tests/supabase_shim.sql >/dev/null
for f in migrations/*.sql; do sql -f "$f" >/dev/null; done
sql -f seed.sql >/dev/null
sql -f tests/rls.test.sql | grep "PASSED"
