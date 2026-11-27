import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

export type QuotaKind =
  | "ai_completion"
  | "whatsapp_outbound"
  | "whatsapp_inbound";

export class QuotaExceededError extends Error {
  constructor(
    public readonly kind: QuotaKind,
    public readonly used: number,
    public readonly limit: number,
  ) {
    super(`Cota mensal excedida (${kind}: ${used}/${limit}).`);
    this.name = "QuotaExceededError";
  }
}

function monthStartUtc(now = new Date()) {
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0),
  ).toISOString();
}

const EVENT_MAP: Record<
  QuotaKind,
  "ai_completion" | "whatsapp_outbound" | "whatsapp_inbound"
> = {
  ai_completion: "ai_completion",
  whatsapp_outbound: "whatsapp_outbound",
  whatsapp_inbound: "whatsapp_inbound",
};

const DEFAULTS: Record<QuotaKind, number> = {
  ai_completion: Number(process.env.DEFAULT_MONTHLY_AI_LIMIT ?? 1000),
  whatsapp_outbound: Number(
    process.env.DEFAULT_MONTHLY_WHATSAPP_OUTBOUND_LIMIT ?? 5000,
  ),
  whatsapp_inbound: Number(
    process.env.DEFAULT_MONTHLY_WHATSAPP_INBOUND_LIMIT ?? 10000,
  ),
};

export async function getOrganizationQuotaLimit(
  supabase: SupabaseClient,
  organizationId: string,
  kind: QuotaKind,
): Promise<number> {
  const { data } = await supabase
    .from("organization_quotas")
    .select(
      "monthly_ai_completions, monthly_whatsapp_outbound, monthly_whatsapp_inbound",
    )
    .eq("organization_id", organizationId)
    .maybeSingle();

  if (!data) return DEFAULTS[kind];

  if (kind === "ai_completion") return data.monthly_ai_completions;
  if (kind === "whatsapp_outbound") return data.monthly_whatsapp_outbound;
  return data.monthly_whatsapp_inbound;
}

export async function getMonthlyUsageCount(
  supabase: SupabaseClient,
  organizationId: string,
  kind: QuotaKind,
): Promise<number> {
  const { count, error } = await supabase
    .from("usage_events")
    .select("id", { count: "exact", head: true })
    .eq("organization_id", organizationId)
    .eq("event_type", EVENT_MAP[kind])
    .gte("occurred_at", monthStartUtc());

  if (error) throw new Error(error.message);
  return count ?? 0;
}

export async function assertWithinQuota(
  supabase: SupabaseClient,
  organizationId: string,
  kind: QuotaKind,
): Promise<{ used: number; limit: number }> {
  const [used, limit] = await Promise.all([
    getMonthlyUsageCount(supabase, organizationId, kind),
    getOrganizationQuotaLimit(supabase, organizationId, kind),
  ]);

  if (used >= limit) {
    throw new QuotaExceededError(kind, used, limit);
  }

  return { used, limit };
}
