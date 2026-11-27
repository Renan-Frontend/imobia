#!/usr/bin/env bash
# Valida migrations + seed + relacionamentos em um Postgres local (sem Docker/Supabase).
# Não exige service_role key — usa superuser local apenas para o teste.

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DB_NAME="${IMOBIA_TEST_DB:-imobia_validate}"
DB_USER="${IMOBIA_TEST_USER:-postgres}"

echo "==> Recriando database ${DB_NAME}"
sudo -u postgres psql -v ON_ERROR_STOP=1 -c "DROP DATABASE IF EXISTS ${DB_NAME};"
sudo -u postgres psql -v ON_ERROR_STOP=1 -c "CREATE DATABASE ${DB_NAME};"

echo "==> Stub auth (Supabase-like)"
sudo -u postgres psql -v ON_ERROR_STOP=1 -d "${DB_NAME}" -f "${ROOT}/supabase/tests/local_auth_stub.sql"

echo "==> Migration schema"
sudo -u postgres psql -v ON_ERROR_STOP=1 -d "${DB_NAME}" -f "${ROOT}/supabase/migrations/20260326120000_init_imobia_schema.sql"

echo "==> Migration RLS"
sudo -u postgres psql -v ON_ERROR_STOP=1 -d "${DB_NAME}" -f "${ROOT}/supabase/migrations/20260326120100_rls_policies.sql"

echo "==> Grants iniciais (espelho Supabase) — hardening sobrescreve whatsapp_channels"
sudo -u postgres psql -v ON_ERROR_STOP=1 -d "${DB_NAME}" <<'SQL'
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to authenticated;
SQL

echo "==> Migration security hardening"
sudo -u postgres psql -v ON_ERROR_STOP=1 -d "${DB_NAME}" -f "${ROOT}/supabase/migrations/20260326200000_security_hardening.sql"

echo "==> Seed"
sudo -u postgres psql -v ON_ERROR_STOP=1 -d "${DB_NAME}" -f "${ROOT}/supabase/seed.sql"

echo "==> Validação de relacionamentos"
sudo -u postgres psql -v ON_ERROR_STOP=1 -d "${DB_NAME}" -f "${ROOT}/supabase/tests/validate_relationships.sql"

echo "==> Validação de hardening de segurança"
sudo -u postgres psql -v ON_ERROR_STOP=1 -d "${DB_NAME}" -f "${ROOT}/supabase/tests/validate_security_hardening.sql"

echo "==> SUCESSO: schema, seed, relacionamentos e hardening OK"
