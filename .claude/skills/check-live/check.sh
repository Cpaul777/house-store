#!/usr/bin/env bash
# Read-only checks against the live project. Prints no row data and no keys.
cd "$(dirname "$0")/../../.." || exit 2
set -a; . ./.env.local || exit 2; set +a
SITE=https://sabanal-store.vercel.app
U=$VITE_SUPABASE_URL; P=$VITE_SUPABASE_PUBLISHABLE_KEY
fail=0
check() { if [ "$2" = "$3" ]; then echo "ok   $1"; else echo "FAIL $1 (got '$2', want '$3')"; fail=1; fi; }
status() { curl -s -o /dev/null -w '%{http_code}' --max-time 20 "$@"; }

check "public sign-up is off" "$(curl -s --max-time 20 "$U/auth/v1/settings" -H "apikey: $P" | grep -o '"disable_signup":[a-z]*')" '"disable_signup":true'
for t in profiles customers products utang_entries customer_balances; do
  check "anonymous cannot read $t" "$(status "$U/rest/v1/$t?limit=1" -H "apikey: $P")" 401
done
for t in profiles customers products utang_entries; do
  check "server key can read $t" "$(status "$U/rest/v1/$t?select=id&limit=1" -H "apikey: $SUPABASE_SECRET_KEY")" 200
done
check "/api/backup rejects no token" "$(status "$SITE/api/backup")" 401
check "/api/users rejects no token" "$(status -X POST "$SITE/api/users")" 401

path=$(curl -s --max-time 20 "$SITE/" | grep -o '/assets/[^"]*\.js')
bundle=$(curl -s --max-time 20 "$SITE$path")
if [ -z "$path" ] || [ -z "$bundle" ]; then check "site bundle downloaded" no yes; fi
for v in SUPABASE_SECRET_KEY SUPABASE_ACCESS_TOKEN DATABASE_PASSWORD; do
  [ -n "${!v}" ] || continue
  case "$bundle" in *"${!v}"*) check "$v absent from bundle" present absent ;; *) check "$v absent from bundle" absent absent ;; esac
done

pending=$(timeout 90 npx supabase db push --remote --dry-run </dev/null 2>&1 | grep -o '"upToDate":[a-z]*')
check "no pending migrations" "$pending" '"upToDate":true'
exit $fail
