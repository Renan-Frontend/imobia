# Integrações — WhatsApp Cloud API + OpenAI

## Segredos (somente servidor)

Nunca use `NEXT_PUBLIC_*` para estes valores:

- `SUPABASE_SERVICE_ROLE_KEY` — webhooks/jobs
- `OPENAI_API_KEY`
- `WHATSAPP_APP_SECRET` — validação `X-Hub-Signature-256`
- `WHATSAPP_VERIFY_TOKEN` — challenge GET do webhook
- Token do canal: `whatsapp_channels.access_token_encrypted` (prefixo `enc:`)

## Webhook

URL: `POST/GET /api/webhooks/whatsapp`

1. **GET** — verificação Meta (`hub.mode`, `hub.verify_token`, `hub.challenge`)
2. **POST** — valida assinatura HMAC-SHA256 → resolve tenant por `phone_number_id` → dedupe por `wamid` (`messages.provider_message_id`) → persiste inbound → (se `status=bot`) roda agente → checa janela 24h → envia via Cloud API → persiste outbound

## OpenAI Responses API

Arquivo: `src/server/integrations/openai/agent.ts`

Tools (function calling), todas com validação Zod e filtro `organization_id`:

| Tool | Função |
|------|--------|
| `search_properties` | Busca imóveis **available** do tenant |
| `get_property_details` | Detalhe por UUID do tenant |
| `create_lead` | Cria/atualiza lead do contato |
| `update_lead` | Atualiza lead do tenant |
| `request_visit` | Cria `appointments` |
| `transfer_to_agent` | `conversations.status = human` |

A IA **não inventa imóveis**: só usa retorno das tools.

## Testes

```bash
pnpm test
```

Cobre assinatura Meta, janela 24h, parse do webhook, validação de tools, isolamento multi-tenant e dedupe por wamid.
