# Banco de dados ImobIA (Supabase / PostgreSQL)

## Modelo multi-tenant

Todas as entidades de negócio (exceto o bootstrap de `organizations`) carregam `organization_id` (UUID) e são protegidas por **Row Level Security**.

```text
organizations
    ├── organization_members  → auth.users
    ├── whatsapp_channels
    ├── ai_settings (1:1)
    ├── properties
    ├── contacts
    │     └── leads → properties?
    │           └── appointments
    ├── conversations → contacts, leads?, whatsapp_channels?
    │     └── messages
    └── usage_events
```

Triggers `assert_same_organization` impedem FKs que apontem para outro tenant (ex.: lead da Horizon com contact da Atlas).

## Tabelas

| Tabela | Papel |
|--------|--------|
| `organizations` | Imobiliária (tenant) |
| `organization_members` | Usuário ↔ org + role (`owner`/`admin`/`agent`) |
| `whatsapp_channels` | Canal WhatsApp; token só encrypted/server |
| `properties` | Catálogo de imóveis |
| `contacts` | Contatos WhatsApp |
| `leads` | Qualificação comercial |
| `conversations` | Threads de atendimento |
| `messages` | Mensagens inbound/outbound |
| `appointments` | Visitas / agenda |
| `ai_settings` | Prompt/modelo por tenant |
| `usage_events` | Métricas (tokens, msgs, handoff) |

## Segurança

- RLS em **todas** as 11 tabelas.
- Helpers: `is_org_member(org_id)`, `has_org_role(org_id, roles[])`.
- `usage_events` só tem SELECT para `owner`/`admin`; INSERT fica para jobs com **service_role no servidor**.
- **Nunca** exponha `SUPABASE_SERVICE_ROLE_KEY` no client, em `NEXT_PUBLIC_*`, logs de browser ou commits.
- Use no browser apenas `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

## Como executar as migrations

### Opção A — Supabase CLI (recomendado)

```bash
# 1. Instalar CLI: https://supabase.com/docs/guides/cli
# 2. Login e link do projeto
supabase login
supabase link --project-ref <SEU_PROJECT_REF>

# 3. Aplicar migrations no remoto
supabase db push

# 4. (Opcional) Seed de desenvolvimento — NÃO rode em produção
supabase db reset   # local: migrations + seed.sql
# ou, remoto com cuidado:
# psql "$DATABASE_URL" -f supabase/seed.sql
```

Local com Docker:

```bash
supabase start
supabase db reset   # aplica migrations + seed
```

### Opção B — SQL direto (CI / Postgres)

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/migrations/20260326120000_init_imobia_schema.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/migrations/20260326120100_rls_policies.sql
# seed apenas em ambientes de teste:
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/seed.sql
```

> Em um projeto Supabase real, o schema `auth` já existe. O stub em `supabase/tests/local_auth_stub.sql` é só para validação offline.

## Validar relacionamentos (obrigatório antes de seguir)

```bash
chmod +x scripts/validate-db-local.sh
./scripts/validate-db-local.sh
```

O script:

1. Cria um database local temporário
2. Aplica stub `auth` + migrations + seed
3. Roda `supabase/tests/validate_relationships.sql`

Checagens incluídas:

- Contagens mínimas do seed (2 orgs, 4 membros, …)
- Ausência de FKs órfãs
- Isolamento `organization_id` entre leads/contacts/conversations/messages/appointments/properties
- RLS habilitado nas 11 tabelas
- Membership: owner Horizon **não** é membro da Atlas
- Trigger rejeita insert cross-tenant em `leads`

Saída esperada: `OK: relacionamentos, isolamento e RLS validados.` e `SUCESSO`.

## Usuários do seed

| Email | Org | Role | Senha (local) |
|-------|-----|------|----------------|
| `owner@horizon.imobia.test` | Horizon Imóveis | owner | `password123` |
| `agent@horizon.imobia.test` | Horizon Imóveis | agent | `password123` |
| `owner@atlas.imobia.test` | Atlas Residencial | owner | `password123` |
| `agent@atlas.imobia.test` | Atlas Residencial | agent | `password123` |

Tokens WhatsApp no seed são **placeholders** (`enc:test_only_...`), não credenciais reais.

## Variáveis de ambiente (app)

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
# SOMENTE servidor — nunca no bundle do browser
SUPABASE_SERVICE_ROLE_KEY=
```

Não versionar `.env` com secrets. Use `.env.example` só com nomes/placeholders.
