# PRD — ImobIA

## 1. Visão do produto

**ImobIA** é um SaaS multi-tenant de atendimento imobiliário que combina **WhatsApp Cloud API** e **OpenAI** para automatizar o primeiro contato, qualificar leads e conectar interessados a corretores humanos — com isolamento total de dados por imobiliária.

**Promessa:** cada imobiliária atende mais leads no WhatsApp, com respostas rápidas e contexto imobiliário, sem misturar dados entre tenants.

---

## 2. Problema

Imobiliárias perdem leads porque:

- Mensagens no WhatsApp chegam fora do horário comercial.
- Corretores repetem as mesmas perguntas (bairro, faixa de preço, tipo de imóvel).
- Não há histórico unificado de conversas e status do lead.
- Ferramentas genéricas de chatbot não entendem o domínio imobiliário nem isolam bem múltiplas empresas.

---

## 3. Objetivos

| Objetivo | Indicador (MVP) |
|----------|-----------------|
| Responder leads no WhatsApp automaticamente | ≥ 80% das mensagens inbound recebem resposta em &lt; 30s |
| Qualificar interesse básico | Lead com intenção + faixa de preço + região capturados |
| Isolar dados por imobiliária | Zero vazamento cross-tenant (RLS + testes) |
| Operação simples para o corretor | Inbox com conversas, status e handoff humano |

### Não-objetivos (fora do MVP)

- App mobile nativo
- Portal público de busca de imóveis para o comprador final
- CRM completo (pipeline avançado, comissões, contratos)
- Integração com portais (ZAP, VivaReal, OLX)
- Multi-idioma além de pt-BR
- Billing / Stripe (pode ser fase posterior)

---

## 4. Personas

### 4.1 Admin da imobiliária (gestor)

- Configura a conta, conecta WhatsApp, define prompt/tom da IA e convida corretores.
- Precisa de visão de volume de conversas e leads qualificados.

### 4.2 Corretor

- Acompanha conversas, assume atendimento humano e atualiza status do lead.
- Quer contexto rápido: o que a IA já perguntou e o que o lead quer.

### 4.3 Lead / interessado (WhatsApp)

- Envia mensagem perguntando sobre imóveis.
- Espera resposta imediata, clara e humana — não um “robô genérico”.

### 4.4 Super-admin ImobIA (plataforma)

- Provisiona tenants, monitora saúde do sistema, suporte técnico.
- Não aparece na UI do MVP para clientes (ferramentas internas mínimas ou SQL/admin Supabase).

---

## 5. Escopo do MVP

### 5.1 Multi-tenant e autenticação

- Cadastro/login (Supabase Auth).
- Modelo: **Organization (imobiliária) → Members → Roles** (`owner`, `admin`, `agent`).
- Isolamento de dados por `organization_id` com **Row Level Security (RLS)** no PostgreSQL.
- Onboarding: criar imobiliária + convidar membros (e-mail).

### 5.2 Configuração da imobiliária

- Dados da empresa (nome, logo opcional, fuso, telefone).
- Credenciais WhatsApp Cloud API **somente no servidor** (secrets / vault).
- Configuração de IA: system prompt base, tom, regras de handoff.
- Catálogo mínimo de imóveis (CRUD simples: título, tipo, bairro, preço, status).

### 5.3 Canal WhatsApp

- Webhook inbound (verificação + eventos de mensagem).
- Envio de respostas via WhatsApp Cloud API.
- Persistência de mensagens e threads por lead/contato.
- Idempotência de webhooks (evitar duplicar mensagens).

### 5.4 Agente de IA

- Orquestração no backend: mensagem → contexto do tenant → OpenAI → resposta.
- Contexto limitado: perfil da imobiliária + imóveis relevantes + histórico recente.
- Detecção de handoff (“quero falar com um corretor”) → marca conversa para humano.
- Segredos OpenAI apenas no servidor (nunca no client).

### 5.5 Inbox operacional

- Lista de conversas (filtros: IA / humano / aguardando).
- Thread de mensagens em tempo quase real (polling ou Realtime Supabase).
- Ações: assumir conversa, devolver à IA, atualizar status do lead.
- UI responsiva (desktop-first para inbox; mobile usável).

### 5.6 Validação e qualidade

- Zod em todas as entradas de API/actions.
- TypeScript `strict`.
- Separação clara: `app/` (UI) vs `server/` / Route Handlers / services.

---

## 6. User journeys (MVP)

### Journey A — Onboarding da imobiliária

1. Owner cria conta e organiza a imobiliária.
2. Convida corretores.
3. Cadastra imóveis básicos.
4. Configura WhatsApp (tokens no servidor) e prompt da IA.
5. Envia mensagem de teste e valida resposta.

### Journey B — Lead no WhatsApp

1. Lead manda “Oi, tem apartamento em Pinheiros?”.
2. Webhook recebe, identifica tenant pelo número/WABA.
3. IA responde, faz 2–3 perguntas de qualificação e sugere imóveis do catálogo.
4. Se pedir humano, conversa vai para a fila do corretor.

### Journey C — Corretor no Inbox

1. Vê conversa “aguardando humano”.
2. Lê histórico + dados do lead.
3. Assume e responde (mensagem sai pelo WhatsApp).
4. Atualiza status (qualificado / visita / perdido).

---

## 7. Requisitos funcionais

| ID | Requisito | Prioridade |
|----|-----------|------------|
| RF-01 | CRUD de organization e membership com roles | P0 |
| RF-02 | Auth e sessão (Supabase) com guardas por role | P0 |
| RF-03 | CRUD de imóveis por tenant | P0 |
| RF-04 | Webhook WhatsApp (verify + receive) | P0 |
| RF-05 | Envio de mensagens WhatsApp | P0 |
| RF-06 | Pipeline IA (OpenAI) com contexto do tenant | P0 |
| RF-07 | Inbox de conversas e handoff | P0 |
| RF-08 | Configuração de prompt/tom da IA | P1 |
| RF-09 | Armazenamento seguro de secrets do tenant | P0 |
| RF-10 | Validação Zod em boundaries | P0 |
| RF-11 | Audit log básico de ações sensíveis | P2 |
| RF-12 | Métricas simples no dashboard | P1 |

---

## 8. Requisitos não funcionais

| ID | Requisito |
|----|-----------|
| RNF-01 | TypeScript strict em todo o monorepo app |
| RNF-02 | Segredos apenas em env server-side / vault; nunca `NEXT_PUBLIC_*` para API keys |
| RNF-03 | RLS obrigatório em todas as tabelas com `organization_id` |
| RNF-04 | Latência alvo de resposta IA &lt; 30s (p95) no MVP |
| RNF-05 | Código organizado por camadas (UI → API → domain → infra) |
| RNF-06 | UI moderna, profissional, responsiva (Tailwind + shadcn/ui) |
| RNF-07 | Observabilidade mínima: logs estruturados de webhook e erros OpenAI/WhatsApp |
| RNF-08 | Migrations versionadas (Supabase) |

---

## 9. Modelo de dados (conceitual)

- **organizations** — imobiliária (tenant)
- **profiles** — usuário vinculado ao auth
- **memberships** — user ↔ org + role
- **properties** — imóveis do tenant
- **whatsapp_accounts** — metadados do canal (phone number id, waba id); secrets fora da tabela plain ou encrypted
- **ai_settings** — prompt, modelo, temperatura, regras de handoff
- **contacts** — leads (wa_id, nome, telefone)
- **conversations** — thread por contato/tenant + status (`bot`, `human`, `closed`)
- **messages** — conteúdo, direção, provider ids, timestamps
- **lead_attributes** — campos de qualificação (JSON tipado / colunas)
- **webhook_events** — raw/idempotency keys (opcional mas recomendado)

Detalhamento físico e políticas RLS: ver `ARCHITECTURE.md`.

---

## 10. Integrações

### OpenAI API

- Chat Completions / Responses API no servidor.
- Modelo configurável por tenant (default da plataforma no MVP).
- Timeout e retry com backoff; fallback de mensagem amigável em falha.

### WhatsApp Cloud API (Meta)

- Webhook HTTPS público.
- Verify token por ambiente (+ opcionalmente por tenant na evolução).
- Tokens de acesso armazenados só no servidor.
- Suporte inicial: mensagens de texto; mídia em fase posterior.

### Supabase

- Auth, PostgreSQL, Storage (logos), Realtime (inbox), Migrations, RLS.

---

## 11. Monetização (orientação futura)

Não bloqueia o MVP. Direção sugerida:

- Plano por imobiliária (seat + volume de conversas/mês).
- Feature flags por plano (handoff, imóveis ilimitados, etc.).

---

## 12. Critérios de sucesso do MVP

1. Duas imobiliárias na mesma app com dados isolados (teste manual + RLS).
2. Lead real (ou sandbox Meta) recebe resposta da IA via WhatsApp.
3. Corretor consegue assumir a conversa no Inbox e responder.
4. Nenhum secret de OpenAI/WhatsApp exposto ao client bundle.
5. Validação Zod cobrindo webhooks e forms principais.

---

## 13. Riscos de produto

- Dependência de aprovação/sandbox da Meta WhatsApp Cloud API.
- Qualidade da IA sem catálogo rico de imóveis.
- Expectativa de “CRM completo” além do atendimento.
- Custo de tokens OpenAI em alto volume.

Mitigações: sandbox Meta cedo; CRUD de imóveis no MVP; escopo explícito no onboarding; limites e truncagem de contexto.

---

## 14. Fases de entrega (resumo)

Detalhamento em `ARCHITECTURE.md` → seção **Plano de tarefas**.

| Fase | Entrega |
|------|---------|
| 0 | Docs + bootstrap Next.js / shadcn / Supabase |
| 1 | Auth + multi-tenant + RLS |
| 2 | Imóveis + settings + UI shell |
| 3 | WhatsApp webhook + persistência |
| 4 | OpenAI agent + handoff |
| 5 | Inbox operacional |
| 6 | Hardening (Zod boundaries, logs, README ops) |

**Regra de ouro:** implementar **uma fase por vez**, com commit e validação antes da próxima.
