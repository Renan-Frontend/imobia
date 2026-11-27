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
  const supabase = await createClient();

  const [
    conversationsOpen,
    leadsActive,
    propertiesAvailable,
    appointmentsUpcoming,
    messagesWeek,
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
      .gte(
        "created_at",
        new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
      ),
  ]);

  const firstError =
    conversationsOpen.error ||
    leadsActive.error ||
    propertiesAvailable.error ||
    appointmentsUpcoming.error ||
    messagesWeek.error;

  if (firstError) {
    throw new AppError(firstError.message, "QUERY_FAILED");
  }

  return {
    conversationsOpen: conversationsOpen.count ?? 0,
    leadsActive: leadsActive.count ?? 0,
    propertiesAvailable: propertiesAvailable.count ?? 0,
    appointmentsUpcoming: appointmentsUpcoming.count ?? 0,
    messagesWeek: messagesWeek.count ?? 0,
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
  const supabase = await createClient();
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
