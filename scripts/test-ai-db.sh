#!/usr/bin/env bash
# Focused AI role/consent checks in throwaway PostgreSQL only.
set -euo pipefail
cd "$(dirname "$0")/.."
export PGOPTIONS="-c client_min_messages=warning"
db="akh_ai_test_$$_${RANDOM}"
createdb "$db"
trap 'dropdb --if-exists "$db"' EXIT
run() { psql -X -q -v ON_ERROR_STOP=1 -d "$db" -f "$1"; }
run supabase/tests/00_local_supabase_stub.sql
for f in supabase/migrations/*.sql; do run "$f"; done
# Check the new migration is safe to reapply.
run supabase/migrations/20261217042335_abstract_ai_preliminary_review.sql
run supabase/tests/26_abstract_ai_reviews.sql
