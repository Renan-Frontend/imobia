import "server-only";

import type { FunctionTool } from "openai/resources/responses/responses";

export const imobiaFunctionTools: FunctionTool[] = [
  {
    type: "function",
    name: "search_properties",
    description:
      "Busca imóveis REAIS disponíveis apenas da imobiliária atual. Nunca invente imóveis.",
    strict: true,
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: {
        query: { type: ["string", "null"] },
        neighborhood: { type: ["string", "null"] },
        city: { type: ["string", "null"] },
        property_type: {
          type: ["string", "null"],
          enum: ["apartment", "house", "commercial", "land", "other", null],
        },
        min_price_brl: { type: ["number", "null"] },
        max_price_brl: { type: ["number", "null"] },
        bedrooms: { type: ["integer", "null"] },
        limit: { type: ["integer", "null"] },
      },
      required: [
        "query",
        "neighborhood",
        "city",
        "property_type",
        "min_price_brl",
        "max_price_brl",
        "bedrooms",
        "limit",
      ],
    },
  },
  {
    type: "function",
    name: "get_property_details",
    description:
      "Obtém detalhes de um imóvel pelo UUID retornado por search_properties, somente da organização atual.",
    strict: true,
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: {
        property_id: { type: "string" },
      },
      required: ["property_id"],
    },
  },
  {
    type: "function",
    name: "create_lead",
    description:
      "Cria ou atualiza o lead do contato atual com dados de qualificação. Peça esclarecimentos se faltar orçamento/bairro/intenção.",
    strict: true,
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: {
        intent: { type: ["string", "null"] },
        budget_min_brl: { type: ["number", "null"] },
        budget_max_brl: { type: ["number", "null"] },
        preferred_neighborhoods: {
          type: ["array", "null"],
          items: { type: "string" },
        },
        property_id: { type: ["string", "null"] },
        notes: { type: ["string", "null"] },
      },
      required: [
        "intent",
        "budget_min_brl",
        "budget_max_brl",
        "preferred_neighborhoods",
        "property_id",
        "notes",
      ],
    },
  },
  {
    type: "function",
    name: "update_lead",
    description: "Atualiza um lead existente da organização atual.",
    strict: true,
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: {
        lead_id: { type: "string" },
        status: {
          type: ["string", "null"],
          enum: [
            "new",
            "qualifying",
            "qualified",
            "appointment",
            "won",
            "lost",
            null,
          ],
        },
        intent: { type: ["string", "null"] },
        budget_min_brl: { type: ["number", "null"] },
        budget_max_brl: { type: ["number", "null"] },
        preferred_neighborhoods: {
          type: ["array", "null"],
          items: { type: "string" },
        },
        property_id: { type: ["string", "null"] },
        notes: { type: ["string", "null"] },
      },
      required: [
        "lead_id",
        "status",
        "intent",
        "budget_min_brl",
        "budget_max_brl",
        "preferred_neighborhoods",
        "property_id",
        "notes",
      ],
    },
  },
  {
    type: "function",
    name: "request_visit",
    description:
      "Agenda visita (appointment) para o lead/contato atual. Exija data/hora clara (ISO 8601 com timezone).",
    strict: true,
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: {
        lead_id: { type: ["string", "null"] },
        property_id: { type: ["string", "null"] },
        scheduled_at: { type: "string" },
        location: { type: ["string", "null"] },
        notes: { type: ["string", "null"] },
      },
      required: ["lead_id", "property_id", "scheduled_at", "location", "notes"],
    },
  },
  {
    type: "function",
    name: "transfer_to_agent",
    description:
      "Transfere a conversa para atendimento humano. Use quando o cliente pedir corretor/humano ou o caso for complexo.",
    strict: true,
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: {
        reason: { type: "string" },
      },
      required: ["reason"],
    },
  },
];
