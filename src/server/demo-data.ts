import { DEMO_ADMIN_USER } from "@/lib/auth/demo-admin";
import type {
  AiSettings,
  Organization,
  OrganizationMember,
  Property,
  WhatsappChannel,
} from "@/types/database";

const now = Date.now();
const hour = 60 * 60 * 1000;
const day = 24 * hour;

export const DEMO_ORG: Organization = {
  id: "demo-org",
  name: "Imobiliária Demonstração",
  slug: "demo",
  timezone: "America/Sao_Paulo",
  phone: "+5511999990000",
  logo_url: null,
  created_at: new Date(now - 90 * day).toISOString(),
  updated_at: new Date(now - 1 * day).toISOString(),
};

export function getDemoDashboardOverview() {
  return {
    kpis: {
      totalLeads: 28,
      activeConversations: 12,
      conversionRate: 18.5,
      appointmentsUpcoming: 5,
      propertiesAvailable: 14,
      messagesWeek: 186,
      leadsDelta: { current: 9, previous: 6 },
      conversationsDelta: { current: 14, previous: 11 },
      appointmentsDelta: { current: 4, previous: 3 },
    },
    pipeline: {
      new: 8,
      qualifying: 7,
      qualified: 9,
      appointment: 4,
    },
    pipelineValueCents: 9_450_000_00,
    avgBudgetCents: 680_000_00,
    highestBudgetCents: 1_850_000_00,
    pipelineLeadCount: 28,
    aiTopLeads: [
      {
        id: "demo-lead-1",
        name: "Ana Souza",
        nextAction: "Confirmar visita agendada",
        probability: 92,
        score: 92,
        status: "appointment",
      },
      {
        id: "demo-lead-2",
        name: "Carlos Lima",
        nextAction: "Sugerir imóveis do catálogo",
        probability: 84,
        score: 84,
        status: "qualified",
      },
      {
        id: "demo-lead-3",
        name: "Marina Costa",
        nextAction: "Confirmar orçamento",
        probability: 71,
        score: 71,
        status: "qualifying",
      },
      {
        id: "demo-lead-4",
        name: "Pedro Alves",
        nextAction: "Qualificar interesse e bairro",
        probability: 58,
        score: 58,
        status: "new",
      },
      {
        id: "demo-lead-5",
        name: "Julia Mendes",
        nextAction: "Sugerir imóveis do catálogo",
        probability: 80,
        score: 80,
        status: "qualified",
      },
    ],
    recentLeads: [
      {
        id: "demo-lead-1",
        name: "Ana Souza",
        status: "appointment",
        type: "compra",
        source: "whatsapp",
        createdAt: new Date(now - 2 * hour).toISOString(),
        propertyTitle: "Apartamento 3 dorms — Moema",
      },
      {
        id: "demo-lead-2",
        name: "Carlos Lima",
        status: "qualified",
        type: "compra",
        source: "whatsapp",
        createdAt: new Date(now - 5 * hour).toISOString(),
        propertyTitle: "Cobertura duplex — Pinheiros",
      },
      {
        id: "demo-lead-3",
        name: "Marina Costa",
        status: "qualifying",
        type: "aluguel",
        source: "whatsapp",
        createdAt: new Date(now - 1 * day).toISOString(),
        propertyTitle: null,
      },
    ],
    recentActivity: [
      {
        id: "demo-evt-1",
        eventType: "whatsapp_inbound",
        occurredAt: new Date(now - 20 * 60 * 1000).toISOString(),
        metadata: { summary: "Lead perguntou sobre Moema" },
      },
      {
        id: "demo-evt-2",
        eventType: "appointment_scheduled",
        occurredAt: new Date(now - 2 * hour).toISOString(),
        metadata: { summary: "Visita marcada para amanhã 15h" },
      },
      {
        id: "demo-evt-3",
        eventType: "ai_reply",
        occurredAt: new Date(now - 3 * hour).toISOString(),
        metadata: { summary: "IA sugeriu 3 imóveis" },
      },
    ],
  };
}

export type DemoDashboardOverview = ReturnType<typeof getDemoDashboardOverview>;

export function getDemoProperties(filters?: {
  status?: string;
  q?: string;
}): Property[] {
  const base: Property[] = [
    {
      id: "demo-prop-1",
      organization_id: DEMO_ORG.id,
      title: "Apartamento 3 dorms — Moema",
      property_type: "apartment",
      status: "available",
      neighborhood: "Moema",
      city: "São Paulo",
      state: "SP",
      price_cents: 1_250_000_00,
      bedrooms: 3,
      bathrooms: 2,
      area_m2: 98,
      description: "Apartamento amplo perto do parque.",
      external_ref: "DEMO-101",
      metadata: {},
      created_at: new Date(now - 10 * day).toISOString(),
      updated_at: new Date(now - 1 * day).toISOString(),
    },
    {
      id: "demo-prop-2",
      organization_id: DEMO_ORG.id,
      title: "Cobertura duplex — Pinheiros",
      property_type: "apartment",
      status: "available",
      neighborhood: "Pinheiros",
      city: "São Paulo",
      state: "SP",
      price_cents: 2_450_000_00,
      bedrooms: 4,
      bathrooms: 3,
      area_m2: 210,
      description: "Cobertura com terraço e vista livre.",
      external_ref: "DEMO-102",
      metadata: {},
      created_at: new Date(now - 20 * day).toISOString(),
      updated_at: new Date(now - 2 * day).toISOString(),
    },
    {
      id: "demo-prop-3",
      organization_id: DEMO_ORG.id,
      title: "Casa térrea — Brooklin",
      property_type: "house",
      status: "reserved",
      neighborhood: "Brooklin",
      city: "São Paulo",
      state: "SP",
      price_cents: 1_890_000_00,
      bedrooms: 3,
      bathrooms: 3,
      area_m2: 180,
      description: "Casa com quintal e vaga coberta.",
      external_ref: "DEMO-103",
      metadata: {},
      created_at: new Date(now - 30 * day).toISOString(),
      updated_at: new Date(now - 3 * day).toISOString(),
    },
    {
      id: "demo-prop-4",
      organization_id: DEMO_ORG.id,
      title: "Studio mobiliado — Vila Madalena",
      property_type: "apartment",
      status: "available",
      neighborhood: "Vila Madalena",
      city: "São Paulo",
      state: "SP",
      price_cents: 620_000_00,
      bedrooms: 1,
      bathrooms: 1,
      area_m2: 42,
      description: "Ideal para investimento ou moradia solo.",
      external_ref: "DEMO-104",
      metadata: {},
      created_at: new Date(now - 8 * day).toISOString(),
      updated_at: new Date(now - 4 * hour).toISOString(),
    },
  ];

  let rows = base;
  if (filters?.status && filters.status !== "all") {
    rows = rows.filter((p) => p.status === filters.status);
  }
  if (filters?.q?.trim()) {
    const q = filters.q.trim().toLowerCase();
    rows = rows.filter((p) =>
      [p.title, p.neighborhood, p.city]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q)),
    );
  }
  return rows;
}

export function getDemoAppointments(status?: string) {
  const rows = [
    {
      id: "demo-appt-1",
      organization_id: DEMO_ORG.id,
      lead_id: "demo-lead-1",
      contact_id: "demo-contact-1",
      property_id: "demo-prop-1",
      scheduled_at: new Date(now + 1 * day).toISOString(),
      status: "scheduled" as const,
      location: "Moema — portaria",
      notes: null,
      created_by: null,
      created_at: new Date(now - 1 * day).toISOString(),
      updated_at: new Date(now - 1 * day).toISOString(),
      contacts: { id: "demo-contact-1", name: "Ana Souza", phone: "+5511999990001" },
      properties: { id: "demo-prop-1", title: "Apartamento 3 dorms — Moema" },
      leads: { id: "demo-lead-1", status: "appointment" as const },
    },
    {
      id: "demo-appt-2",
      organization_id: DEMO_ORG.id,
      lead_id: "demo-lead-2",
      contact_id: "demo-contact-2",
      property_id: "demo-prop-2",
      scheduled_at: new Date(now + 2 * day).toISOString(),
      status: "scheduled" as const,
      location: "Pinheiros — visita com corretor",
      notes: null,
      created_by: null,
      created_at: new Date(now - 2 * day).toISOString(),
      updated_at: new Date(now - 2 * day).toISOString(),
      contacts: { id: "demo-contact-2", name: "Carlos Lima", phone: "+5511999990002" },
      properties: { id: "demo-prop-2", title: "Cobertura duplex — Pinheiros" },
      leads: { id: "demo-lead-2", status: "qualified" as const },
    },
    {
      id: "demo-appt-3",
      organization_id: DEMO_ORG.id,
      lead_id: "demo-lead-5",
      contact_id: "demo-contact-5",
      property_id: "demo-prop-4",
      scheduled_at: new Date(now - 3 * day).toISOString(),
      status: "completed" as const,
      location: "Vila Madalena",
      notes: null,
      created_by: null,
      created_at: new Date(now - 5 * day).toISOString(),
      updated_at: new Date(now - 3 * day).toISOString(),
      contacts: { id: "demo-contact-5", name: "Julia Mendes", phone: "+5511999990005" },
      properties: { id: "demo-prop-4", title: "Studio mobiliado — Vila Madalena" },
      leads: { id: "demo-lead-5", status: "qualified" as const },
    },
  ];

  if (status && status !== "all") {
    return rows.filter((row) => row.status === status);
  }
  return rows;
}

export function getDemoLeads(status?: string) {
  const rows = [
    {
      id: "demo-lead-1",
      status: "appointment",
      source: "whatsapp",
      budget_min_cents: 900_000_00,
      budget_max_cents: 1_400_000_00,
      preferred_neighborhoods: ["Moema", "Brooklin"],
      created_at: new Date(now - 2 * hour).toISOString(),
      contacts: {
        id: "demo-contact-1",
        name: "Ana Souza",
        phone: "+5511999990001",
      },
      properties: { id: "demo-prop-1", title: "Apartamento 3 dorms — Moema" },
    },
    {
      id: "demo-lead-2",
      status: "qualified",
      source: "whatsapp",
      budget_min_cents: 1_800_000_00,
      budget_max_cents: 2_600_000_00,
      preferred_neighborhoods: ["Pinheiros"],
      created_at: new Date(now - 5 * hour).toISOString(),
      contacts: {
        id: "demo-contact-2",
        name: "Carlos Lima",
        phone: "+5511999990002",
      },
      properties: { id: "demo-prop-2", title: "Cobertura duplex — Pinheiros" },
    },
    {
      id: "demo-lead-3",
      status: "qualifying",
      source: "whatsapp",
      budget_min_cents: 3_500_00,
      budget_max_cents: 5_500_00,
      preferred_neighborhoods: ["Vila Madalena"],
      created_at: new Date(now - 1 * day).toISOString(),
      contacts: {
        id: "demo-contact-3",
        name: "Marina Costa",
        phone: "+5511999990003",
      },
      properties: null,
    },
    {
      id: "demo-lead-4",
      status: "new",
      source: "whatsapp",
      budget_min_cents: null,
      budget_max_cents: null,
      preferred_neighborhoods: ["Brooklin"],
      created_at: new Date(now - 2 * day).toISOString(),
      contacts: {
        id: "demo-contact-4",
        name: "Pedro Alves",
        phone: "+5511999990004",
      },
      properties: null,
    },
    {
      id: "demo-lead-5",
      status: "won",
      source: "whatsapp",
      budget_min_cents: 550_000_00,
      budget_max_cents: 650_000_00,
      preferred_neighborhoods: ["Vila Madalena"],
      created_at: new Date(now - 8 * day).toISOString(),
      contacts: {
        id: "demo-contact-5",
        name: "Julia Mendes",
        phone: "+5511999990005",
      },
      properties: {
        id: "demo-prop-4",
        title: "Studio mobiliado — Vila Madalena",
      },
    },
  ];

  if (status && status !== "all") {
    return rows.filter((row) => row.status === status);
  }
  return rows;
}

export function getDemoConversations(status?: string) {
  const rows = [
    {
      id: "demo-conv-1",
      organization_id: DEMO_ORG.id,
      contact_id: "demo-contact-1",
      lead_id: "demo-lead-1",
      whatsapp_channel_id: "demo-wa-1",
      status: "human" as const,
      assigned_user_id: DEMO_ADMIN_USER.id,
      last_message_at: new Date(now - 15 * 60 * 1000).toISOString(),
      created_at: new Date(now - 2 * day).toISOString(),
      updated_at: new Date(now - 15 * 60 * 1000).toISOString(),
      contacts: {
        id: "demo-contact-1",
        name: "Ana Souza",
        phone: "+5511999990001",
        wa_id: "5511999990001",
      },
    },
    {
      id: "demo-conv-2",
      organization_id: DEMO_ORG.id,
      contact_id: "demo-contact-2",
      lead_id: "demo-lead-2",
      whatsapp_channel_id: "demo-wa-1",
      status: "bot" as const,
      assigned_user_id: null,
      last_message_at: new Date(now - 40 * 60 * 1000).toISOString(),
      created_at: new Date(now - 1 * day).toISOString(),
      updated_at: new Date(now - 40 * 60 * 1000).toISOString(),
      contacts: {
        id: "demo-contact-2",
        name: "Carlos Lima",
        phone: "+5511999990002",
        wa_id: "5511999990002",
      },
    },
    {
      id: "demo-conv-3",
      organization_id: DEMO_ORG.id,
      contact_id: "demo-contact-3",
      lead_id: "demo-lead-3",
      whatsapp_channel_id: "demo-wa-1",
      status: "bot" as const,
      assigned_user_id: null,
      last_message_at: new Date(now - 3 * hour).toISOString(),
      created_at: new Date(now - 3 * day).toISOString(),
      updated_at: new Date(now - 3 * hour).toISOString(),
      contacts: {
        id: "demo-contact-3",
        name: "Marina Costa",
        phone: "+5511999990003",
        wa_id: "5511999990003",
      },
    },
    {
      id: "demo-conv-4",
      organization_id: DEMO_ORG.id,
      contact_id: "demo-contact-5",
      lead_id: "demo-lead-5",
      whatsapp_channel_id: "demo-wa-1",
      status: "closed" as const,
      assigned_user_id: DEMO_ADMIN_USER.id,
      last_message_at: new Date(now - 6 * day).toISOString(),
      created_at: new Date(now - 10 * day).toISOString(),
      updated_at: new Date(now - 6 * day).toISOString(),
      contacts: {
        id: "demo-contact-5",
        name: "Julia Mendes",
        phone: "+5511999990005",
        wa_id: "5511999990005",
      },
    },
  ];

  if (status && status !== "all") {
    return rows.filter((row) => row.status === status);
  }
  return rows;
}

export function getDemoTeam(): OrganizationMember[] {
  return [
    {
      id: "demo-member-1",
      organization_id: DEMO_ORG.id,
      user_id: DEMO_ADMIN_USER.id,
      role: "owner",
      created_at: new Date(now - 90 * day).toISOString(),
      updated_at: new Date(now - 90 * day).toISOString(),
    },
    {
      id: "demo-member-2",
      organization_id: DEMO_ORG.id,
      user_id: "00000000-0000-0000-0000-0000000000a2",
      role: "agent",
      created_at: new Date(now - 30 * day).toISOString(),
      updated_at: new Date(now - 30 * day).toISOString(),
    },
  ];
}

export function getDemoWhatsappChannels(): WhatsappChannel[] {
  return [
    {
      id: "demo-wa-1",
      organization_id: DEMO_ORG.id,
      phone_number_id: "demo-phone-number-id",
      waba_id: "demo-waba-id",
      display_phone: "+55 11 99999-0000",
      access_token_encrypted: null,
      is_active: true,
      created_at: new Date(now - 60 * day).toISOString(),
      updated_at: new Date(now - 2 * day).toISOString(),
    },
  ];
}

export function getDemoAiSettings(): AiSettings {
  return {
    organization_id: DEMO_ORG.id,
    system_prompt:
      "Você é o assistente da Imobiliária Demonstração. Qualifique leads e sugira imóveis do catálogo.",
    model: "gpt-4.1-mini",
    temperature: 0.4,
    handoff_keywords: ["falar com humano", "corretor", "atendente"],
    is_enabled: true,
    created_at: new Date(now - 60 * day).toISOString(),
    updated_at: new Date(now - 2 * day).toISOString(),
  };
}

export function getDemoPropertyById(id: string) {
  return getDemoProperties().find((property) => property.id === id) ?? null;
}
