# Relatório de auditoria técnica — ImobIA

**Data:** 2026-03-26 (America/Sao_Paulo)  
**Escopo:** isolamento multi-tenant, RLS, tokens, webhooks, dedupe, falhas OpenAI/Meta, quotas, logs/auditoria, testes  
**Evidência automatizada:** `pnpm test` (33) + `./scripts/validate-db-local.sh` (relacionamentos + hardening)

---

## Resumo executivo

| # | Tema | Antes | Depois | Severidade residual |
|---|------|-------|--------|---------------------|
| 1 | Isolamento entre imobiliárias | Bom (RLS + filtros), risco em upsert WhatsApp | Guard de ownership + trigger imutável `organization_id` | Baixa |
| 2 | Políticas RLS | Completas nas 11 tabelas | + `organization_quotas`, `audit_logs`; token write-only | Baixa |
| 3 | Proteção de tokens | Token legível via SELECT authenticated | Coluna sem SELECT para authenticated | Média* |
| 4 | Validação de webhooks | Assinatura + Zod OK; vazava erros de config | Respostas genéricas + logs estruturados | Baixa |
| 5 | Mensagens duplicadas | wamid + unique | Mantido; coberto por testes | Baixa |
| 6 | Falhas OpenAI | Exceção sem fallback ao usuário | Fallback + audit; sem contar cota em falha | Baixa |
| 7 | Falhas Meta | Throw sem retry tipado | `WhatsappSendError` + 1 retry retryable | Baixa |
| 8 | Limites de utilização | Ausentes | `organization_quotas` + `assertWithinQuota` | Baixa |
| 9 | Logs e auditoria | `console.error` pontual | logger com redação + `audit_logs` | Baixa |
| 10 | Testes | 22 | **33** (+ quotas, fallback, Meta, guard, redação) | — |

\*Armazenamento ainda usa prefixo `enc:` (não criptografia forte). Recomendado vault/KMS na próxima fase.

---

## 1. Isolamento entre imobiliárias

**Verificado**
- Queries/actions filtram `organization_id`.
- Tools da IA filtram por tenant; testes bloqueiam property/lead cross-org.
- Trigger `assert_same_organization` no schema.

**Problema crítico corrigido**
- `upsert` em `whatsapp_channels` por `phone_number_id` poderia sobrescrever canal de outro tenant.

**Correção**
- `assertWhatsappChannelOwnership` + insert/update escopado.
- Trigger `prevent_whatsapp_org_reassign`.

**Testes:** `tests/channel-guard.test.ts`, `tests/tool-handlers.test.ts`, SQL `validate_relationships.sql`.

---

## 2. Políticas RLS

**Verificado**
- RLS nas tabelas de negócio; helpers `is_org_member` / `has_org_role`.
- Validação local confirma RLS + isolamento sob role `authenticated`.

**Correção**
- RLS em `organization_quotas` e `audit_logs`.
- Grants coluna a coluna em `whatsapp_channels`.

**Testes:** `validate_relationships.sql`, `validate_security_hardening.sql`.

---

## 3. Proteção de tokens

**Problemas**
- `access_token_encrypted` era selecionável por qualquer membro (RLS SELECT *).
- Prefix `enc:` não é criptografia real.

**Correções**
- `REVOKE` SELECT da coluna para `authenticated`; INSERT/UPDATE permitidos (write-only).
- Queries da UI nunca pedem a coluna.
- Logger redige secrets.
- Webhook GET/POST não vazam detalhes de configuração.

**Testes:** `validate_security_hardening.sql`, `tests/logger-redaction.test.ts`.

**Residual:** migrar para vault/pgcrypto + `TOKEN_ENCRYPTION_KEY`.

---

## 4. Validação de webhooks

**Verificado**
- GET challenge + verify token.
- POST: HMAC SHA-256 (`X-Hub-Signature-256`), Zod payload.

**Correções**
- Erros de config → `500`/`webhook_error` genéricos.
- Resposta pública não ecoa `result.errors[]` detalhados (só contagem).

**Testes:** `tests/whatsapp-signature.test.ts`, `tests/whatsapp-webhook-parse.test.ts`.

---

## 5. Mensagens duplicadas

**Verificado**
- Lookup prévio por `provider_message_id` + unique constraint (`23505`).

**Testes:** `tests/inbound-dedupe.test.ts`.

---

## 6. Tratamento de falhas da OpenAI

**Problema**
- Exceção em `responses.create` interrompia o fluxo sem resposta ao lead.

**Correção**
- `runImobiaAgent` captura falha → `OPENAI_FALLBACK_REPLY`.
- Não incrementa `ai_completion` em falha.
- `audit_logs` / log estruturado `openai.fallback_reply`.

**Testes:** `tests/openai-fallback.test.ts`.

---

## 7. Tratamento de falhas da Meta

**Problema**
- Falhas de rede/API sem classificação nem retry.

**Correção**
- `WhatsappSendError` com `retryable` (429/5xx).
- Uma retentativa automática; falha final → audit `whatsapp.send_failed`.

**Testes:** `tests/meta-errors.test.ts`.

---

## 8. Limites de utilização

**Problema**
- Sem teto mensal → risco de custo OpenAI/WhatsApp.

**Correção**
- Tabela `organization_quotas` + defaults via env.
- `assertWithinQuota` antes de inbound/AI/outbound.
- Mensagem amigável ao atingir cota de AI/outbound.

**Testes:** `tests/quotas.test.ts`, seed/trigger de quotas na validação SQL.

---

## 9. Logs e auditoria

**Correção**
- `logStructured` JSON com redação de secrets.
- Tabela `audit_logs` (RLS owner/admin SELECT; escrita service_role).
- Eventos: cota, token ausente, fallback OpenAI, falha Meta, webhook processado.

**Testes:** `tests/logger-redaction.test.ts` + migration RLS check.

---

## 10. Testes automatizados

```bash
pnpm test
# Test Files  11 passed
# Tests       33 passed

./scripts/validate-db-local.sh
# OK: relacionamentos, isolamento e RLS validados.
# OK: hardening de segurança validado.
```

---

## Como reproduzir a validação

```bash
pnpm install
pnpm test
./scripts/validate-db-local.sh
pnpm build
```

Migrations novas: `supabase/migrations/20260326200000_security_hardening.sql`  
Aplicar com `supabase db push` (ou reset local).

---

## Itens não bloqueantes (próximos)

1. Criptografia real do token WhatsApp (KMS/Vault).
2. Fila assíncrona no webhook (latência Meta &lt; timeout).
3. Template messages fora da janela 24h.
4. Painel UI de quotas/audit_logs.
5. Idempotency key dedicada além de `messages.provider_message_id`.

---

## Veredito

**Aprovado para continuidade do MVP** após as correções críticas desta auditoria, com evidência em testes automatizados (33) e validação SQL de RLS/hardening. Não remover funcionalidades existentes; resíduos documentados acima.
