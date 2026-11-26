# ARCHITECTURE — ImobIA

## 1. Princípios

1. **Multi-tenant por `organization_id`** — toda entidade de negócio carrega o tenant; RLS no PostgreSQL é a última linha de defesa.
2. **Secrets só no servidor** — OpenAI, WhatsApp tokens e service role nunca vão para o client (`NEXT_PUBLIC_*` só para URL/anon key públicas).
3. **Boundaries explícitos** — UI → Route Handlers / Server Actions → services de domínio → clientes de infra (Supabase, OpenAI, WhatsApp).
4. **Validação na borda** — Zod em webhooks, forms e payloads de API.
5. **Incremental** — cada fase entrega um slice utilizável; não construir plataforma “completa” de uma vez.

---

## 2. Visão de alto nível

```
┌─────────────────────────────────────────────────────────────┐
│                     Next.js App Router                      │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────────────┐  │
│  │ Marketing /  │  │ App SaaS UI  │  │ Route Handlers    │  │
│  │ Auth pages   │  │ (shadcn)     │  │ /api/webhooks/*   │  │
│  └──────────────┘  └──────┬───────┘  └─────────┬─────────┘  │
│                           │ Server Actions      │            │
│                           ▼                     ▼            │
│                  ┌─────────────────────────────────┐         │
│                  │     Domain Services (server)    │         │
│                  │  tenants · inbox · ai · wa      │         │
│                  └────────────┬────────────────────┘         │
└───────────────────────────────┼──────────────────────────────┘
                                │
        ┌───────────────────────┼───────────────────────┐
        ▼                       ▼                       ▼
┌───────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Supabase    │     │  OpenAI API     │     │ WhatsApp Cloud  │
│ Auth · PG ·   │     │  (server only)  │     │ API (server)    │
│ RLS · Realtime│     └─────────────────┘     └─────────────────┘
└───────────────┘
```

### Separação frontend / backend

| Camada | Responsabilidade | Onde vive |
|--------|------------------|-----------|
| UI | Páginas, componentes, estados de loading/empty/error | `src/app`, `src/components` |
| Contracts | Schemas Zod + tipos inferidos | `src/lib/validations`, `src/types` |
| Application | Casos de uso (criar imóvel, processar webhook) | `src/server/services` |
| Infrastructure | Clientes HTTP/SDK, DB | `src/server/integrations`, `src/lib/supabase` |
| Data | Schema SQL, RLS, migrations | `supabase/migrations` |

Server Actions e Route Handlers são **adapters HTTP**, não lugar de regra de negócio pesada.

---

## 3. Estratégia multi-tenant

### Modelo escolhido: **shared database + shared schema + `organization_id`**

Justificativa para o MVP:

- Operação simples no Supabase.
- RLS nativo no PostgreSQL.
- Custo e DX melhores que schema-por-tenant ou DB-por-tenant.

### Isolamento

1. Toda query de negócio filtra por `organization_id` (aplicação).
2. RLS garante isolamento mesmo com bug na aplicação (defesa em profundidade).
3. Cliente browser usa **anon key + JWT do usuário**; policies checam `memberships`.
4. Jobs/webhooks usam **service role** no servidor, mas **sempre** resolvem o tenant explicitamente (ex.: pelo `phone_number_id` do WhatsApp) antes de escrever.

### Resolução de tenant no WhatsApp

```
inbound webhook
  → extrair phone_number_id / waba_id
  → lookup whatsapp_accounts (server, service role)
  → organization_id
  → processar mensagem no escopo desse tenant
```

### Roles

| Role | Poderes (MVP) |
|------|----------------|
| `owner` | Tudo + billing futuro + deletar org |
| `admin` | Settings, imóveis, membros, inbox |
| `agent` | Inbox + leitura de imóveis |

---

## 4. Stack

| Camada | Tecnologia |
|--------|------------|
| Framework | Next.js (App Router) |
| Linguagem | TypeScript **strict** |
| Estilo | Tailwind CSS |
| Componentes | shadcn/ui |
| Auth + DB | Supabase (Auth, PostgreSQL, Realtime, Storage) |
| Validação | Zod |
| IA | OpenAI API (server-only) |
| Mensageria | WhatsApp Cloud API (Meta) |
| Package manager | pnpm (recomendado) |

### Variáveis de ambiente (exemplos)

**Públicas (client):**

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

**Somente servidor:**

- `SUPABASE_SERVICE_ROLE_KEY`
- `OPENAI_API_KEY` (plataforma; tenants podem ter key própria depois)
- `WHATSAPP_APP_SECRET` / `WHATSAPP_VERIFY_TOKEN` (plataforma)
- Tokens por tenant: **não** em `.env` global — vault/tabela encrypted ou Supabase Vault

Nunca sobrescrever `.env` sem confirmação do responsável.

---

## 5. Schema PostgreSQL (MVP)

```text
organizations
  id, name, slug, created_at, ...

profiles
  id (FK auth.users), full_name, avatar_url, ...

memberships
  id, organization_id, user_id, role, created_at
  UNIQUE(organization_id, user_id)

properties
  id, organization_id, title, type, neighborhood, city,
  price_cents, status, description, metadata jsonb, ...

whatsapp_accounts
  id, organization_id, phone_number_id, waba_id,
  display_phone, is_active, ...
  -- access_token: encrypted column ou referência a vault

ai_settings
  organization_id PK, system_prompt, model, temperature,
  handoff_keywords text[], ...

contacts
  id, organization_id, wa_id, name, phone, ...

conversations
  id, organization_id, contact_id, status (bot|human|closed),
  assigned_user_id, last_message_at, ...

messages
  id, organization_id, conversation_id, direction (in|out),
  body, provider_message_id, ai_generated bool, created_at, ...

lead_profiles
  contact_id PK, intent, budget_min, budget_max,
  neighborhoods text[], notes, ...

webhook_receipts
  id, provider, idempotency_key UNIQUE, payload jsonb, received_at
```

### RLS (padrão)

- `authenticated` só acessa rows cuja `organization_id` está em `memberships` do `auth.uid()`.
- Policies de write respeitam role (`agent` não edita `ai_settings`).
- Tabelas de webhook/idempotency: **sem** acesso client; só service role.

---

## 6. Fluxos críticos

### 6.1 Webhook WhatsApp → resposta IA

```
POST /api/webhooks/whatsapp
  1. Validar assinatura (X-Hub-Signature-256) com app secret
  2. Parse + Zod (payload Meta)
  3. Idempotency: se provider_message_id já existe → 200
  4. Resolver organization_id
  5. Upsert contact + conversation
  6. Persistir message inbound
  7. Se conversation.status = human → não chamar IA (só notificar inbox)
  8. Se bot → montar contexto (ai_settings + properties + last N messages)
  9. Chamar OpenAI (timeout)
 10. Persistir message outbound + enviar WhatsApp API
 11. Se handoff detectado → status=human
 12. Sempre responder 200 rápido o suficiente para o Meta
     (se necessário: enfileirar processamento; MVP pode processar sync com cuidado de timeout)
```

### 6.2 Resposta humana no Inbox

```
Server Action sendHumanReply
  1. Auth + membership + role
  2. Zod(body)
  3. Garantir conversation.organization_id do usuário
  4. Enviar WhatsApp API
  5. Persistir message (ai_generated=false)
```

---

## 7. Estrutura de pastas proposta

```text
/
├── docs/
│   ├── PRD.md
│   └── ARCHITECTURE.md
├── public/
├── src/
│   ├── app/
│   │   ├── (marketing)/
│   │   │   ├── page.tsx                 # landing
│   │   │   └── layout.tsx
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx
│   │   │   └── signup/page.tsx
│   │   ├── (app)/
│   │   │   ├── layout.tsx               # shell autenticado
│   │   │   ├── dashboard/page.tsx
│   │   │   ├── inbox/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [conversationId]/page.tsx
│   │   │   ├── properties/
│   │   │   ├── settings/
│   │   │   │   ├── organization/
│   │   │   │   ├── whatsapp/
│   │   │   │   ├── ai/
│   │   │   │   └── team/
│   │   │   └── onboarding/
│   │   ├── api/
│   │   │   └── webhooks/
│   │   │       └── whatsapp/route.ts
│   │   ├── layout.tsx
│   │   └── globals.css
│   ├── components/
│   │   ├── ui/                          # shadcn
│   │   ├── layout/                      # sidebar, topbar
│   │   ├── inbox/
│   │   ├── properties/
│   │   └── settings/
│   ├── lib/
│   │   ├── utils.ts
│   │   ├── supabase/
│   │   │   ├── client.ts                # browser
│   │   │   ├── server.ts                # RSC / actions
│   │   │   └── admin.ts                 # service role (server-only)
│   │   └── validations/
│   │       ├── auth.ts
│   │       ├── property.ts
│   │       ├── whatsapp-webhook.ts
│   │       └── ai.ts
│   ├── server/
│   │   ├── services/
│   │   │   ├── organizations.ts
│   │   │   ├── properties.ts
│   │   │   ├── conversations.ts
│   │   │   ├── inbound-message.ts
│   │   │   └── handoff.ts
│   │   └── integrations/
│   │       ├── openai/
│   │       │   ├── client.ts
│   │       │   └── agent.ts
│   │       └── whatsapp/
│   │           ├── client.ts
│   │           ├── verify.ts
│   │           └── send.ts
│   ├── types/
│   │   ├── database.ts                  # gerado ou manual
│   │   └── domain.ts
│   └── middleware.ts                    # sessão / rotas protegidas
├── supabase/
│   ├── migrations/
│   ├── seed.sql
│   └── config.toml
├── .env.example
├── README.md
├── package.json
└── tsconfig.json                        # strict: true
```

### Regras de importação

- `components/**` e `app/**` (client) **não** importam `server/integrations/**` nem `lib/supabase/admin.ts`.
- Marcadores `import "server-only"` nos módulos sensíveis.
- Schemas Zod compartilhados em `lib/validations` (seguros para client se não contiverem secrets).

---

## 8. UI / UX (diretrizes)

- Shell SaaS: sidebar + conteúdo; mobile com drawer.
- Estados obrigatórios: empty, loading, error em inbox e imóveis.
- Landing: marca **ImobIA** como sinal hero; uma headline, uma frase, um CTA; visual imobiliário real (não dashboard genérico no primeiro viewport).
- Evitar clichês visuais de IA (roxo default, glow excessivo); direção: confiança profissional + calor humano do atendimento (neutros frios + um accent controlado).
- shadcn/ui para primitivos (Button, Input, Dialog, Table, Sheet, etc.).

---

## 9. Segurança

| Tema | Abordagem |
|------|-----------|
| Secrets | Server-only; tokens WhatsApp por tenant encrypted/vault |
| Webhook | Validar signature HMAC; verify token no GET |
| RLS | Obrigatório; testar com dois tenants |
| CSRF | Server Actions do Next + cookies httpOnly do Supabase |
| Prompt injection | Sanitizar/limitar histórico; system prompt imutável pelo lead; não executar tools perigosas no MVP |
| Rate limit | Middleware/edge ou fila futura no webhook |
| Logs | Não logar tokens nem PII completa em plain text em produção |

---

## 10. Riscos técnicos

| # | Risco | Impacto | Mitigação |
|---|-------|---------|-----------|
| R1 | Timeout do webhook Meta enquanto espera OpenAI | Mensagens reenviadas / falhas | Responder 200 após persistir inbound; processar async (fila/queue) assim que possível; no MVP sync com timeout curto + mensagem de “um momento” |
| R2 | Vazamento cross-tenant | Crítico (confiança/LGPD) | RLS + testes com 2 orgs; service role só com tenant resolvido |
| R3 | Tokens WhatsApp no client ou em logs | Comprometimento da conta Meta | `server-only`, lint/CI grepping `NEXT_PUBLIC_.*TOKEN`, vault |
| R4 | Sandbox/aprovação Meta lenta | Bloqueia canal real | Desenvolver com mock do webhook + fixtures; documentar setup Meta |
| R5 | Custo/latência OpenAI | UX e margem | Truncar contexto; modelo barato no MVP; cache de catálogo resumido |
| R6 | Prompt injection pedindo dados de outro tenant | Vazamento via modelo | Contexto só do tenant; sem tools de SQL livre; system prompt fixo |
| R7 | Duplicidade de mensagens (retries Meta) | Inbox poluído / respostas duplicadas | `provider_message_id` unique + `webhook_receipts` |
| R8 | Realtime mal configurado | Inbox stale ou leak | Channels filtrados por org; policies Realtime |
| R9 | Schema drift TypeScript ↔ Postgres | Bugs em runtime | Types gerados (`supabase gen types`) na fase 1+ |
| R10 | Escopo creep (CRM completo) | Atraso | PRD como contrato; fases pequenas |

---

## 11. Observabilidade (MVP)

- Logs estruturados JSON: `request_id`, `organization_id`, `conversation_id`, `event`.
- Contadores manuais depois: mensagens/dia, falhas OpenAI, falhas WhatsApp.
- Dashboard de produto: totais simples (conversas abertas, leads da semana).

---

## 12. Plano de tarefas (pequenas, sequenciais)

### Fase 0 — Fundação (docs + bootstrap)

- [x] `docs/PRD.md`
- [x] `docs/ARCHITECTURE.md`
- [ ] Scaffold Next.js (App Router, TS strict, Tailwind, ESLint)
- [ ] shadcn/ui init + componentes base
- [ ] `.env.example` (sem secrets reais)
- [ ] `README.md` de setup local
- [ ] Supabase projeto local / config inicial

**Done when:** `pnpm dev` sobe a app vazia com layout base.

### Fase 1 — Auth + multi-tenant + RLS

- [ ] Migrations: `organizations`, `profiles`, `memberships`
- [ ] Trigger/profile on signup
- [ ] RLS policies
- [ ] Páginas login/signup
- [ ] Onboarding: criar organização
- [ ] Middleware de rotas autenticadas
- [ ] Helpers `requireUser` / `requireMembership`

**Done when:** usuário cria org e só vê dados dela.

### Fase 2 — Shell SaaS + imóveis + settings

- [ ] Layout autenticado (sidebar)
- [ ] CRUD properties (Zod + Server Actions)
- [ ] Settings: organização, AI prompt básico (sem WhatsApp ainda)
- [ ] Empty/loading/error states

**Done when:** admin cadastra imóveis e edita prompt.

### Fase 3 — WhatsApp ingress

- [ ] Tabela `whatsapp_accounts`, `contacts`, `conversations`, `messages`, `webhook_receipts`
- [ ] `GET/POST /api/webhooks/whatsapp` (verify + signature + Zod)
- [ ] Persistência inbound
- [ ] Client de envio (texto)
- [ ] Mock/fixture para testes locais sem Meta

**Done when:** payload de fixture cria conversa/mensagem no DB.

### Fase 4 — Agente OpenAI + handoff

- [ ] `server/integrations/openai`
- [ ] Montagem de contexto por tenant
- [ ] Persistência outbound + send WhatsApp
- [ ] Detecção de handoff → `status=human`
- [ ] Tratamento de erro com fallback

**Done when:** mensagem de teste recebe resposta da IA no fluxo mock/sandbox.

### Fase 5 — Inbox

- [ ] Lista de conversas + filtros
- [ ] Thread + composer (humano)
- [ ] Assumir / devolver à IA
- [ ] Realtime ou polling
- [ ] Responsivo (sheet no mobile)

**Done when:** corretor assume e responde pelo Inbox.

### Fase 6 — Hardening

- [ ] Revisão de RLS com 2 tenants
- [ ] Auditoria de imports `server-only`
- [ ] Logs estruturados
- [ ] README de deploy + checklist Meta/OpenAI
- [ ] Tipos gerados do Supabase

**Done when:** checklist de segurança do MVP fechado.

---

## 13. Ordem de implementação imediata

**Próximo passo único após este documento:** executar **Fase 0** (scaffold da aplicação), sem WhatsApp/OpenAI ainda.

Não iniciar Fases 3–5 até Auth + RLS (Fase 1) estarem estáveis.

---

## 14. Decisões em aberto (resolver nas fases)

1. Fila async (Inngest / QStash / Supabase Edge) vs sync no MVP para o webhook.
2. Vault: coluna pgcrypto vs Supabase Vault vs secrets da plataforma só no início.
3. OpenAI: Chat Completions vs Responses API (escolher na Fase 4).
4. Billing: adiar até pós-MVP confirmado.

Preferência sugerida para MVP: **sync com timeouts + idempotency**; tokens WhatsApp **encrypted at rest**; OpenAI **Chat Completions** por simplicidade.
