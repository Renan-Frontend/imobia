# ImobIA

SaaS multi-tenant de atendimento imobiliário com **IA** e **WhatsApp**.

Várias imobiliárias na mesma aplicação, cada uma com dados isolados, inbox operacional e agente que qualifica leads no WhatsApp.

## Status

**Fase atual: banco de dados (migrations Supabase + RLS + seed).**  
Landing/app Next.js ainda não é o foco desta etapa.

| Documento | Conteúdo |
|-----------|----------|
| [docs/PRD.md](./docs/PRD.md) | Visão, personas, MVP, requisitos, jornadas |
| [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) | Multi-tenant, pastas, fluxos, riscos, tarefas por fase |
| [docs/DATABASE.md](./docs/DATABASE.md) | Schema, RLS, como migrar e validar relacionamentos |

### Banco (rápido)

```bash
# Com Supabase CLI
supabase db push          # remoto
supabase db reset         # local + seed

# Validação offline (Postgres local)
./scripts/validate-db-local.sh
```

## Stack (obrigatória)

- Next.js (App Router) + TypeScript strict
- Tailwind CSS + shadcn/ui
- Supabase (Auth + PostgreSQL + RLS)
- OpenAI API (somente servidor)
- WhatsApp Cloud API (somente servidor)
- Validação com Zod

## Fases de desenvolvimento

0. Docs + bootstrap Next.js / shadcn / Supabase  
1. Auth + multi-tenant + RLS  
2. Shell SaaS + imóveis + settings  
3. Webhook WhatsApp + persistência  
4. Agente OpenAI + handoff  
5. Inbox operacional  
6. Hardening (segurança, logs, tipos)

Detalhes e critérios “done when” em `docs/ARCHITECTURE.md` §12.

## Próximo passo

Implementar a **Fase 0**: scaffold do Next.js com TypeScript strict, Tailwind, shadcn/ui e `.env.example` — sem WhatsApp/OpenAI ainda.

## Segurança

Segredos (OpenAI, WhatsApp, service role) ficam **apenas no servidor**. Nada de API keys em `NEXT_PUBLIC_*`.
