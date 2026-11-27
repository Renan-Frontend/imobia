import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createLeadArgsSchema,
  getPropertyDetailsArgsSchema,
  requestVisitArgsSchema,
  searchPropertiesArgsSchema,
  transferToAgentArgsSchema,
  updateLeadArgsSchema,
} from "@/lib/validations/ai-tools";

export type ToolContext = {
  organizationId: string;
  contactId: string;
  conversationId: string;
  leadId: string | null;
  supabase: SupabaseClient;
};

function stripNulls<T extends Record<string, unknown>>(input: T) {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (value !== null && value !== undefined) out[key] = value;
  }
  return out;
}

function publicProperty(row: Record<string, unknown>) {
  return {
    id: row.id,
    title: row.title,
    property_type: row.property_type,
    status: row.status,
    neighborhood: row.neighborhood,
    city: row.city,
    state: row.state,
    price_brl:
      typeof row.price_cents === "number" ? row.price_cents / 100 : null,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    area_m2: row.area_m2,
    description: row.description,
  };
}

export async function executeImobiaTool(
  name: string,
  rawArgs: unknown,
  ctx: ToolContext,
): Promise<{ result: unknown; leadId?: string | null; transferred?: boolean }> {
  switch (name) {
    case "search_properties": {
      const parsed = searchPropertiesArgsSchema.safeParse(
        stripNulls((rawArgs ?? {}) as Record<string, unknown>),
      );
      if (!parsed.success) {
        return {
          result: {
            error: "argumentos_invalidos",
            details: parsed.error.flatten(),
          },
        };
      }

      const args = parsed.data;
      let query = ctx.supabase
        .from("properties")
        .select(
          "id, title, property_type, status, neighborhood, city, state, price_cents, bedrooms, bathrooms, area_m2, description",
        )
        .eq("organization_id", ctx.organizationId)
        .eq("status", "available");

      if (args.property_type) query = query.eq("property_type", args.property_type);
      if (args.neighborhood) {
        query = query.ilike("neighborhood", `%${args.neighborhood}%`);
      }
      if (args.city) query = query.ilike("city", `%${args.city}%`);
      if (args.bedrooms != null) query = query.gte("bedrooms", args.bedrooms);
      if (args.min_price_brl != null) {
        query = query.gte("price_cents", Math.round(args.min_price_brl * 100));
      }
      if (args.max_price_brl != null) {
        query = query.lte("price_cents", Math.round(args.max_price_brl * 100));
      }
      if (args.query) {
        query = query.or(
          `title.ilike.%${args.query}%,description.ilike.%${args.query}%,neighborhood.ilike.%${args.query}%`,
        );
      }

      const { data, error } = await query
        .order("updated_at", { ascending: false })
        .limit(args.limit ?? 5);

      if (error) {
        return { result: { error: "query_failed", message: error.message } };
      }

      return {
        result: {
          count: data?.length ?? 0,
          properties: (data ?? []).map((row) =>
            publicProperty(row as Record<string, unknown>),
          ),
          note:
            (data?.length ?? 0) === 0
              ? "Nenhum imóvel disponível encontrado com esses filtros. Não invente opções."
              : "Use apenas estes imóveis na resposta ao cliente.",
        },
      };
    }

    case "get_property_details": {
      const parsed = getPropertyDetailsArgsSchema.safeParse(rawArgs);
      if (!parsed.success) {
        return {
          result: {
            error: "argumentos_invalidos",
            details: parsed.error.flatten(),
          },
        };
      }

      const { data, error } = await ctx.supabase
        .from("properties")
        .select(
          "id, title, property_type, status, neighborhood, city, state, price_cents, bedrooms, bathrooms, area_m2, description",
        )
        .eq("organization_id", ctx.organizationId)
        .eq("id", parsed.data.property_id)
        .maybeSingle();

      if (error) {
        return { result: { error: "query_failed", message: error.message } };
      }
      if (!data) {
        return {
          result: {
            error: "not_found",
            message:
              "Imóvel não encontrado nesta organização. Não invente detalhes.",
          },
        };
      }

      return { result: { property: publicProperty(data as Record<string, unknown>) } };
    }

    case "create_lead": {
      const parsed = createLeadArgsSchema.safeParse(
        stripNulls((rawArgs ?? {}) as Record<string, unknown>),
      );
      if (!parsed.success) {
        return {
          result: {
            error: "argumentos_invalidos",
            details: parsed.error.flatten(),
          },
        };
      }

      const args = parsed.data;
      if (
        args.budget_min_brl != null &&
        args.budget_max_brl != null &&
        args.budget_min_brl > args.budget_max_brl
      ) {
        return {
          result: {
            error: "argumentos_invalidos",
            message: "budget_min_brl não pode ser maior que budget_max_brl.",
          },
        };
      }

      if (args.property_id) {
        const { data: property } = await ctx.supabase
          .from("properties")
          .select("id")
          .eq("organization_id", ctx.organizationId)
          .eq("id", args.property_id)
          .maybeSingle();
        if (!property) {
          return {
            result: {
              error: "property_not_in_org",
              message: "property_id não pertence a esta organização.",
            },
          };
        }
      }

      const payload = {
        organization_id: ctx.organizationId,
        contact_id: ctx.contactId,
        property_id: args.property_id ?? null,
        status: "qualifying" as const,
        source: "whatsapp",
        intent: args.intent ?? null,
        budget_min_cents:
          args.budget_min_brl != null
            ? Math.round(args.budget_min_brl * 100)
            : null,
        budget_max_cents:
          args.budget_max_brl != null
            ? Math.round(args.budget_max_brl * 100)
            : null,
        preferred_neighborhoods: args.preferred_neighborhoods ?? [],
        notes: args.notes ?? null,
      };

      let leadId = ctx.leadId;
      if (leadId) {
        const { error } = await ctx.supabase
          .from("leads")
          .update(payload)
          .eq("organization_id", ctx.organizationId)
          .eq("id", leadId);
        if (error) {
          return { result: { error: "update_failed", message: error.message } };
        }
      } else {
        const { data, error } = await ctx.supabase
          .from("leads")
          .insert(payload)
          .select("id")
          .single();
        if (error) {
          return { result: { error: "insert_failed", message: error.message } };
        }
        leadId = data.id;
        await ctx.supabase
          .from("conversations")
          .update({ lead_id: leadId })
          .eq("organization_id", ctx.organizationId)
          .eq("id", ctx.conversationId);
      }

      return {
        leadId,
        result: { ok: true, lead_id: leadId },
      };
    }

    case "update_lead": {
      const parsed = updateLeadArgsSchema.safeParse(
        stripNulls((rawArgs ?? {}) as Record<string, unknown>),
      );
      if (!parsed.success) {
        return {
          result: {
            error: "argumentos_invalidos",
            details: parsed.error.flatten(),
          },
        };
      }

      const args = parsed.data;
      const patch: Record<string, unknown> = {};
      if (args.status) patch.status = args.status;
      if (args.intent !== undefined) patch.intent = args.intent ?? null;
      if (args.notes !== undefined) patch.notes = args.notes ?? null;
      if (args.preferred_neighborhoods) {
        patch.preferred_neighborhoods = args.preferred_neighborhoods;
      }
      if (args.budget_min_brl != null) {
        patch.budget_min_cents = Math.round(args.budget_min_brl * 100);
      }
      if (args.budget_max_brl != null) {
        patch.budget_max_cents = Math.round(args.budget_max_brl * 100);
      }
      if (args.property_id !== undefined) {
        if (args.property_id) {
          const { data: property } = await ctx.supabase
            .from("properties")
            .select("id")
            .eq("organization_id", ctx.organizationId)
            .eq("id", args.property_id)
            .maybeSingle();
          if (!property) {
            return {
              result: {
                error: "property_not_in_org",
                message: "property_id não pertence a esta organização.",
              },
            };
          }
        }
        patch.property_id = args.property_id;
      }

      const { data, error } = await ctx.supabase
        .from("leads")
        .update(patch)
        .eq("organization_id", ctx.organizationId)
        .eq("id", args.lead_id)
        .select("id")
        .maybeSingle();

      if (error) {
        return { result: { error: "update_failed", message: error.message } };
      }
      if (!data) {
        return {
          result: {
            error: "not_found",
            message: "Lead não encontrado nesta organização.",
          },
        };
      }

      return { leadId: data.id, result: { ok: true, lead_id: data.id } };
    }

    case "request_visit": {
      const parsed = requestVisitArgsSchema.safeParse(
        stripNulls((rawArgs ?? {}) as Record<string, unknown>),
      );
      if (!parsed.success) {
        return {
          result: {
            error: "argumentos_invalidos",
            details: parsed.error.flatten(),
            hint: "Peça data/hora com fuso (ISO 8601).",
          },
        };
      }

      const args = parsed.data;
      let leadId = args.lead_id ?? ctx.leadId;

      if (!leadId) {
        const { data: lead, error } = await ctx.supabase
          .from("leads")
          .insert({
            organization_id: ctx.organizationId,
            contact_id: ctx.contactId,
            property_id: args.property_id ?? null,
            status: "appointment",
            source: "whatsapp",
          })
          .select("id")
          .single();
        if (error) {
          return { result: { error: "lead_create_failed", message: error.message } };
        }
        leadId = lead.id;
        await ctx.supabase
          .from("conversations")
          .update({ lead_id: leadId })
          .eq("id", ctx.conversationId)
          .eq("organization_id", ctx.organizationId);
      } else {
        const { data: lead } = await ctx.supabase
          .from("leads")
          .select("id")
          .eq("organization_id", ctx.organizationId)
          .eq("id", leadId)
          .maybeSingle();
        if (!lead) {
          return {
            result: {
              error: "lead_not_in_org",
              message: "lead_id não pertence a esta organização.",
            },
          };
        }
        await ctx.supabase
          .from("leads")
          .update({
            status: "appointment",
            property_id: args.property_id ?? null,
          })
          .eq("id", leadId)
          .eq("organization_id", ctx.organizationId);
      }

      if (args.property_id) {
        const { data: property } = await ctx.supabase
          .from("properties")
          .select("id")
          .eq("organization_id", ctx.organizationId)
          .eq("id", args.property_id)
          .maybeSingle();
        if (!property) {
          return {
            result: {
              error: "property_not_in_org",
              message: "property_id não pertence a esta organização.",
            },
          };
        }
      }

      const { data: appointment, error } = await ctx.supabase
        .from("appointments")
        .insert({
          organization_id: ctx.organizationId,
          lead_id: leadId,
          contact_id: ctx.contactId,
          property_id: args.property_id ?? null,
          scheduled_at: args.scheduled_at,
          status: "scheduled",
          location: args.location ?? null,
          notes: args.notes ?? null,
        })
        .select("id, scheduled_at")
        .single();

      if (error) {
        return {
          result: { error: "appointment_failed", message: error.message },
        };
      }

      return {
        leadId,
        result: {
          ok: true,
          appointment_id: appointment.id,
          scheduled_at: appointment.scheduled_at,
        },
      };
    }

    case "transfer_to_agent": {
      const parsed = transferToAgentArgsSchema.safeParse(rawArgs);
      if (!parsed.success) {
        return {
          result: {
            error: "argumentos_invalidos",
            details: parsed.error.flatten(),
          },
        };
      }

      await ctx.supabase
        .from("conversations")
        .update({ status: "human" })
        .eq("organization_id", ctx.organizationId)
        .eq("id", ctx.conversationId);

      await ctx.supabase.from("usage_events").insert({
        organization_id: ctx.organizationId,
        event_type: "handoff",
        quantity: 1,
        metadata: {
          conversation_id: ctx.conversationId,
          reason: parsed.data.reason,
        },
      });

      return {
        transferred: true,
        result: {
          ok: true,
          status: "human",
          message:
            "Conversa transferida para um corretor humano. Informe o cliente que em breve alguém da equipe responde.",
        },
      };
    }

    default:
      return {
        result: {
          error: "unknown_tool",
          message: `Ferramenta não suportada: ${name}`,
        },
      };
  }
}
