import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { AppError } from "@/server/auth";
import type {
  AiSettings,
  Appointment,
  Contact,
  Conversation,
  Lead,
  Message,
  OrganizationMember,
  Property,
  WhatsappChannel,
} from "@/types/database";

export async function getDashboardMetrics(organizationId: string) {
  const overview = await getDashboardOverview(organizationId);
  return {
    conversationsOpen: overview.kpis.activeConversations,
    leadsActive: overview.kpis.totalLeads,
    propertiesAvailable: overview.kpis.propertiesAvailable,
    appointmentsUpcoming: overview.kpis.appointmentsUpcoming,
    messagesWeek: overview.kpis.messagesWeek,
  };
}

async function countCreatedBetween(
  organizationId: string,
  table: "leads" | "conversations" | "appointments",
  fromIso: string,
  toIso: string,
) {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from(table)
    .select("id", { count: "exact", head: true })
    .eq("organization_id", organizationId)
    .gte("created_at", fromIso)
    .lt("created_at", toIso);
  if (error) throw new AppError(error.message, "QUERY_FAILED");
  return count ?? 0;
}

function leadScore(lead: {
  status: string;
  budget_max_cents: number | null;
  preferred_neighborhoods: string[] | null;
}) {
  let score = 40;
  if (lead.status === "qualifying") score += 10;
  if (lead.status === "qualified") score += 25;
  if (lead.status === "appointment") score += 35;
  if (lead.status === "won") score += 50;
  if (lead.budget_max_cents && lead.budget_max_cents > 0) score += 15;
  if ((lead.preferred_neighborhoods?.length ?? 0) > 0) score += 10;
  return Math.min(99, score);
}

function nextActionForStatus(status: string) {
  switch (status) {
    case "new":
      return "Qualificar interesse e bairro";
    case "qualifying":
      return "Confirmar orçamento";
    case "qualified":
      return "Sugerir imóveis do catálogo";
    case "appointment":
      return "Confirmar visita agendada";
    case "won":
      return "Follow-up pós-venda";
    case "lost":
      return "Reengajar em 30 dias";
    default:
      return "Revisar conversa";
  }
}

export async function getDashboardOverview(organizationId: string) {
  const supabase = await createClient();
  const now = Date.now();
  const week = 7 * 24 * 60 * 60 * 1000;
  const thisWeekFrom = new Date(now - week).toISOString();
  const prevWeekFrom = new Date(now - 2 * week).toISOString();
  const prevWeekTo = thisWeekFrom;

  const [
    conversationsOpen,
    leadsActive,
    leadsWon,
    leadsTotal,
    propertiesAvailable,
    appointmentsUpcoming,
    messagesWeek,
    leadsThisWeek,
    leadsPrevWeek,
    conversationsThisWeek,
    conversationsPrevWeek,
    appointmentsThisWeek,
    appointmentsPrevWeek,
    pipelineLeads,
    recentLeads,
    recentActivity,
  ] = await Promise.all([
    supabase
      .from("conversations")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", organizationId)
      .neq("status", "closed"),
    supabase
      .from("leads")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", organizationId)
      .in("status", ["new", "qualifying", "qualified", "appointment"]),
    supabase
      .from("leads")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", organizationId)
      .eq("status", "won"),
    supabase
      .from("leads")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", organizationId),
    supabase
      .from("properties")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", organizationId)
      .eq("status", "available"),
    supabase
      .from("appointments")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", organizationId)
      .eq("status", "scheduled")
      .gte("scheduled_at", new Date().toISOString()),
    supabase
      .from("messages")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", organizationId)
      .gte("created_at", thisWeekFrom),
    countCreatedBetween(organizationId, "leads", thisWeekFrom, new Date(now).toISOString()),
    countCreatedBetween(organizationId, "leads", prevWeekFrom, prevWeekTo),
    countCreatedBetween(
      organizationId,
      "conversations",
      thisWeekFrom,
      new Date(now).toISOString(),
    ),
    countCreatedBetween(
      organizationId,
      "conversations",
      prevWeekFrom,
      prevWeekTo,
    ),
    countCreatedBetween(
      organizationId,
      "appointments",
      thisWeekFrom,
      new Date(now).toISOString(),
    ),
    countCreatedBetween(
      organizationId,
      "appointments",
      prevWeekFrom,
      prevWeekTo,
    ),
    supabase
      .from("leads")
      .select(
        "id, status, budget_min_cents, budget_max_cents, preferred_neighborhoods, source, created_at, contacts(id, name, phone)",
      )
      .eq("organization_id", organizationId)
      .in("status", ["new", "qualifying", "qualified", "appointment"])
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("leads")
      .select(
        "id, status, source, created_at, intent, contacts(id, name, phone), properties(id, title)",
      )
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false })
      .limit(6),
    supabase
      .from("usage_events")
      .select("id, event_type, metadata, occurred_at")
      .eq("organization_id", organizationId)
      .order("occurred_at", { ascending: false })
      .limit(8),
  ]);

  const firstError =
    conversationsOpen.error ||
    leadsActive.error ||
    leadsWon.error ||
    leadsTotal.error ||
    propertiesAvailable.error ||
    appointmentsUpcoming.error ||
    messagesWeek.error ||
    pipelineLeads.error ||
    recentLeads.error ||
    recentActivity.error;

  if (firstError) {
    throw new AppError(firstError.message, "QUERY_FAILED");
  }

  const pipelineRows = pipelineLeads.data ?? [];
  const pipeline = {
    new: pipelineRows.filter((l) => l.status === "new").length,
    qualifying: pipelineRows.filter((l) => l.status === "qualifying").length,
    qualified: pipelineRows.filter((l) => l.status === "qualified").length,
    appointment: pipelineRows.filter((l) => l.status === "appointment").length,
  };

  const budgets = pipelineRows
    .map((l) => l.budget_max_cents)
    .filter((v): v is number => typeof v === "number" && v > 0);
  const pipelineValueCents = budgets.reduce((sum, v) => sum + v, 0);
  const avgBudgetCents =
    budgets.length > 0
      ? Math.round(budgets.reduce((a, b) => a + b, 0) / budgets.length)
      : null;
  const highestBudgetCents =
    budgets.length > 0 ? Math.max(...budgets) : null;

  const totalLeadsCount = leadsTotal.count ?? 0;
  const wonCount = leadsWon.count ?? 0;
  const conversionRate =
    totalLeadsCount > 0 ? Math.round((wonCount / totalLeadsCount) * 1000) / 10 : 0;

  const aiTopLeads = [...pipelineRows]
    .map((lead) => {
      const score = leadScore({
        status: lead.status,
        budget_max_cents: lead.budget_max_cents,
        preferred_neighborhoods: lead.preferred_neighborhoods,
      });
      return {
        id: lead.id,
        name:
          (lead.contacts as { name?: string | null; phone?: string | null } | null)
            ?.name ||
          (lead.contacts as { phone?: string | null } | null)?.phone ||
          "Lead sem nome",
        nextAction: nextActionForStatus(lead.status),
        probability: score,
        score,
        status: lead.status,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  return {
    kpis: {
      totalLeads: leadsActive.count ?? 0,
      activeConversations: conversationsOpen.count ?? 0,
      conversionRate,
      appointmentsUpcoming: appointmentsUpcoming.count ?? 0,
      propertiesAvailable: propertiesAvailable.count ?? 0,
      messagesWeek: messagesWeek.count ?? 0,
      leadsDelta: { current: leadsThisWeek, previous: leadsPrevWeek },
      conversationsDelta: {
        current: conversationsThisWeek,
        previous: conversationsPrevWeek,
      },
      appointmentsDelta: {
        current: appointmentsThisWeek,
        previous: appointmentsPrevWeek,
      },
    },
    pipeline,
    pipelineValueCents,
    avgBudgetCents,
    highestBudgetCents,
    pipelineLeadCount: pipelineRows.length,
    aiTopLeads,
    recentLeads: (recentLeads.data ?? []).map((lead) => ({
      id: lead.id,
      name:
        (lead.contacts as { name?: string | null; phone?: string | null } | null)
          ?.name ||
        (lead.contacts as { phone?: string | null } | null)?.phone ||
        "Lead sem nome",
      status: lead.status,
      type: lead.intent || "—",
      source: lead.source,
      createdAt: lead.created_at,
      propertyTitle:
        (lead.properties as { title?: string } | null)?.title ?? null,
    })),
    recentActivity: (recentActivity.data ?? []).map((event) => ({
      id: event.id,
      eventType: event.event_type,
      occurredAt: event.occurred_at,
      metadata: (event.metadata ?? {}) as Record<string, unknown>,
    })),
  };
}

export async function listConversations(
  organizationId: string,
  status?: string,
) {
  const supabase = await createClient();
  let query = supabase
    .from("conversations")
    .select("*, contacts(id, name, phone, wa_id)")
    .eq("organization_id", organizationId)
    .order("last_message_at", { ascending: false, nullsFirst: false });

  if (status && status !== "all") {
    query = query.eq("status", status);
  }

  const { data, error } = await query;
  if (error) throw new AppError(error.message, "QUERY_FAILED");
  return (data ?? []) as Array<
    Conversation & { contacts: Pick<Contact, "id" | "name" | "phone" | "wa_id"> | null }
  >;
}

export async function getConversationThread(
  organizationId: string,
  conversationId: string,
) {
  const supabase = await createClient();
  const { data: conversation, error } = await supabase
    .from("conversations")
    .select("*, contacts(*)")
    .eq("organization_id", organizationId)
    .eq("id", conversationId)
    .maybeSingle();

  if (error) throw new AppError(error.message, "QUERY_FAILED");
  if (!conversation) return null;

  const { data: messages, error: messagesError } = await supabase
    .from("messages")
    .select("*")
    .eq("organization_id", organizationId)
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true });

  if (messagesError) throw new AppError(messagesError.message, "QUERY_FAILED");

  return {
    conversation: conversation as Conversation & { contacts: Contact | null },
    messages: (messages ?? []) as Message[],
  };
}

export async function listLeads(organizationId: string, status?: string) {
  const supabase = await createClient();
  let query = supabase
    .from("leads")
    .select("*, contacts(id, name, phone), properties(id, title)")
    .eq("organization_id", organizationId)
    .order("created_at", { ascending: false });

  if (status && status !== "all") {
    query = query.eq("status", status);
  }

  const { data, error } = await query;
  if (error) throw new AppError(error.message, "QUERY_FAILED");
  return data ?? [];
}

export async function listProperties(
  organizationId: string,
  filters?: { status?: string; q?: string },
) {
  const supabase = await createClient();
  let query = supabase
    .from("properties")
    .select("*")
    .eq("organization_id", organizationId)
    .order("updated_at", { ascending: false });

  if (filters?.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }
  if (filters?.q?.trim()) {
    query = query.or(
      `title.ilike.%${filters.q.trim()}%,neighborhood.ilike.%${filters.q.trim()}%,city.ilike.%${filters.q.trim()}%`,
    );
  }

  const { data, error } = await query;
  if (error) throw new AppError(error.message, "QUERY_FAILED");
  return (data ?? []) as Property[];
}

export async function getProperty(organizationId: string, id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("properties")
    .select("*")
    .eq("organization_id", organizationId)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new AppError(error.message, "QUERY_FAILED");
  return data as Property | null;
}

export async function listAppointments(
  organizationId: string,
  status?: string,
) {
  const supabase = await createClient();
  let query = supabase
    .from("appointments")
    .select(
      "*, contacts(id, name, phone), properties(id, title), leads(id, status)",
    )
    .eq("organization_id", organizationId)
    .order("scheduled_at", { ascending: true });

  if (status && status !== "all") {
    query = query.eq("status", status);
  }

  const { data, error } = await query;
  if (error) throw new AppError(error.message, "QUERY_FAILED");
  return (data ?? []) as Array<
    Appointment & {
      contacts: Pick<Contact, "id" | "name" | "phone"> | null;
      properties: Pick<Property, "id" | "title"> | null;
      leads: Pick<Lead, "id" | "status"> | null;
    }
  >;
}

export async function listTeam(organizationId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("organization_members")
    .select("*")
    .eq("organization_id", organizationId)
    .order("created_at", { ascending: true });

  if (error) throw new AppError(error.message, "QUERY_FAILED");
  return (data ?? []) as OrganizationMember[];
}

export async function getWhatsappChannels(organizationId: string) {
  // Mesmo padrão do webhook: service_role + filtro explícito por org
  // (grants por coluna em authenticated falham no PostgREST).
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("whatsapp_channels")
    .select(
      "id, organization_id, phone_number_id, waba_id, display_phone, is_active, created_at, updated_at",
    )
    .eq("organization_id", organizationId)
    .order("created_at", { ascending: false });

  if (error) throw new AppError(error.message, "QUERY_FAILED");
  return (data ?? []) as Omit<WhatsappChannel, "access_token_encrypted">[];
}

export async function getAiSettings(organizationId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ai_settings")
    .select("*")
    .eq("organization_id", organizationId)
    .maybeSingle();

  if (error) throw new AppError(error.message, "QUERY_FAILED");
  return data as AiSettings | null;
}
