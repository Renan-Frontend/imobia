# ImobIA

SaaS multi-tenant de atendimento imobiliário com **IA** e **WhatsApp**.

## Stack

- Next.js (App Router) + TypeScript strict
- Tailwind CSS + shadcn/ui
- Supabase (Auth + PostgreSQL + RLS)
- Zod (validação nas Server Actions)

## Painel admin

Rotas:

- `/dashboard` — métricas da organização
- `/inbox` — conversas WhatsApp
- `/leads` — leads
- `/properties`, `/properties/new`, `/properties/[id]`
- `/appointments`
- `/settings`, `/settings/whatsapp`, `/settings/assistant`
- `/team`

Dados vêm do Supabase com filtro `organization_id` + RLS. Sem dados fictícios na UI.

## Setup local

```bash
pnpm install
cp .env.example .env.local
# preencha NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY
# SUPABASE_SERVICE_ROLE_KEY somente servidor — nunca NEXT_PUBLIC_

# migrations
supabase db push   # ou ./scripts/validate-db-local.sh para validar offline

pnpm dev           # http://127.0.0.1:3847
```

Documentação:

- [docs/PRD.md](./docs/PRD.md)
- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)
- [docs/DATABASE.md](./docs/DATABASE.md)
