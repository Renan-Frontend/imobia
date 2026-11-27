export type MemberRole = "owner" | "admin" | "agent";

export type PropertyType =
  | "apartment"
  | "house"
  | "commercial"
  | "land"
  | "other";

export type PropertyStatus =
  | "draft"
  | "available"
  | "reserved"
  | "sold"
  | "inactive";

export type LeadStatus =
  | "new"
  | "qualifying"
  | "qualified"
  | "appointment"
  | "won"
  | "lost";

export type ConversationStatus = "bot" | "human" | "closed";

export type MessageDirection = "inbound" | "outbound";

export type AppointmentStatus =
  | "scheduled"
  | "completed"
  | "cancelled"
  | "no_show";

export type Organization = {
  id: string;
  name: string;
  slug: string;
  timezone: string;
  phone: string | null;
  logo_url: string | null;
  created_at: string;
  updated_at: string;
};

export type OrganizationMember = {
  id: string;
  organization_id: string;
  user_id: string;
  role: MemberRole;
  created_at: string;
  updated_at: string;
};

export type Property = {
  id: string;
  organization_id: string;
  title: string;
  property_type: PropertyType;
  status: PropertyStatus;
  neighborhood: string | null;
  city: string | null;
  state: string | null;
  price_cents: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  area_m2: number | null;
  description: string | null;
  external_ref: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export type Contact = {
  id: string;
  organization_id: string;
  wa_id: string;
  name: string | null;
  phone: string | null;
  email: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export type Lead = {
  id: string;
  organization_id: string;
  contact_id: string;
  property_id: string | null;
  status: LeadStatus;
  source: string;
  intent: string | null;
  budget_min_cents: number | null;
  budget_max_cents: number | null;
  preferred_neighborhoods: string[];
  notes: string | null;
  assigned_user_id: string | null;
  created_at: string;
  updated_at: string;
};

export type Conversation = {
  id: string;
  organization_id: string;
  contact_id: string;
  lead_id: string | null;
  whatsapp_channel_id: string | null;
  status: ConversationStatus;
  assigned_user_id: string | null;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Message = {
  id: string;
  organization_id: string;
  conversation_id: string;
  direction: MessageDirection;
  body: string;
  provider_message_id: string | null;
  ai_generated: boolean;
  sent_by_user_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
};

export type Appointment = {
  id: string;
  organization_id: string;
  lead_id: string;
  contact_id: string;
  property_id: string | null;
  scheduled_at: string;
  status: AppointmentStatus;
  location: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type WhatsappChannel = {
  id: string;
  organization_id: string;
  phone_number_id: string;
  waba_id: string;
  display_phone: string | null;
  access_token_encrypted: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type AiSettings = {
  organization_id: string;
  system_prompt: string;
  model: string;
  temperature: number;
  handoff_keywords: string[];
  is_enabled: boolean;
  created_at: string;
  updated_at: string;
};

export type MembershipWithOrg = OrganizationMember & {
  organizations: Organization;
};
