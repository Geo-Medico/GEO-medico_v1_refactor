#!/bin/bash
set -e
DB=healthcaredb
OWNER=healthcare

echo "=== Changing table ownership ==="
psql -U postgres -d $DB -Atc "SELECT tablename FROM pg_tables WHERE schemaname='public';" | while read t; do
  psql -U postgres -d $DB -c "ALTER TABLE public.$t OWNER TO $OWNER;"
  echo "  Table $t -> $OWNER"
done

echo "=== Changing sequence ownership ==="
psql -U postgres -d $DB -Atc "SELECT sequencename FROM pg_sequences WHERE schemaname='public';" | while read s; do
  psql -U postgres -d $DB -c "ALTER SEQUENCE public.$s OWNER TO $OWNER;"
  echo "  Sequence $s -> $OWNER"
done

echo "=== Changing function ownership ==="
psql -U postgres -d $DB -Atc "SELECT proname FROM pg_proc p JOIN pg_namespace n ON p.pronamespace=n.oid WHERE n.nspname='public';" | while read f; do
  psql -U postgres -d $DB -c "ALTER FUNCTION public.$f() OWNER TO $OWNER;" 2>/dev/null || true
done

echo "=== Granting all privileges ==="
psql -U postgres -d $DB -c "GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO $OWNER;"
psql -U postgres -d $DB -c "GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO $OWNER;"
psql -U postgres -d $DB -c "ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO $OWNER;"
psql -U postgres -d $DB -c "ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO $OWNER;"

echo "=== DONE ==="
