-- ImobIA — schema multi-tenant (PostgreSQL / Supabase)
-- Extensões, enums, tabelas, FKs e índices.
-- service_role nunca deve ser usada no client; apenas no servidor.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

create type public.member_role as enum ('owner', 'admin', 'agent');

create type public.property_type as enum (
  'apartment',
  'house',
  'commercial',
  'land',
  'other'
);

create type public.property_status as enum (
  'draft',
  'available',
  'reserved',
  'sold',
  'inactive'
);

create type public.lead_status as enum (
  'new',
  'qualifying',
  'qualified',
  'appointment',
  'won',
  'lost'
);

create type public.conversation_status as enum ('bot', 'human', 'closed');

create type public.message_direction as enum ('inbound', 'outbound');

create type public.appointment_status as enum (
  'scheduled',
  'completed',
  'cancelled',
  'no_show'
);

create type public.usage_event_type as enum (
  'whatsapp_inbound',
  'whatsapp_outbound',
  'ai_completion',
  'ai_token',
  'handoff'
);

-- ---------------------------------------------------------------------------
-- Helper: updated_at
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- organizations
-- ---------------------------------------------------------------------------

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null,
  timezone text not null default 'America/Sao_Paulo',
  phone text,
  logo_url text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint organizations_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  constraint organizations_slug_unique unique (slug)
);

create trigger organizations_set_updated_at
before update on public.organizations
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- organization_members
-- ---------------------------------------------------------------------------

create table public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.member_role not null default 'agent',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint organization_members_org_user_unique unique (organization_id, user_id)
);

create index organization_members_user_id_idx
  on public.organization_members (user_id);

create index organization_members_org_role_idx
  on public.organization_members (organization_id, role);

create trigger organization_members_set_updated_at
before update on public.organization_members
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- whatsapp_channels
-- Tokens ficam encrypted / server-only — nunca NEXT_PUBLIC_*.
-- ---------------------------------------------------------------------------

create table public.whatsapp_channels (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  phone_number_id text not null,
  waba_id text not null,
  display_phone text,
  -- Armazenar apenas ciphertext / referência a vault. Nunca token em plain no client.
  access_token_encrypted text,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint whatsapp_channels_phone_number_id_unique unique (phone_number_id)
);

create index whatsapp_channels_organization_id_idx
  on public.whatsapp_channels (organization_id);

create index whatsapp_channels_active_org_idx
  on public.whatsapp_channels (organization_id)
  where is_active = true;

create trigger whatsapp_channels_set_updated_at
before update on public.whatsapp_channels
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- properties
-- ---------------------------------------------------------------------------

create table public.properties (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  title text not null,
  property_type public.property_type not null default 'apartment',
  status public.property_status not null default 'draft',
  neighborhood text,
  city text,
  state text,
  price_cents bigint check (price_cents is null or price_cents >= 0),
  bedrooms smallint check (bedrooms is null or bedrooms >= 0),
  bathrooms smallint check (bathrooms is null or bathrooms >= 0),
  area_m2 numeric(10, 2) check (area_m2 is null or area_m2 >= 0),
  description text,
  external_ref text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index properties_organization_id_idx
  on public.properties (organization_id);

create index properties_org_status_idx
  on public.properties (organization_id, status);

create index properties_org_city_neighborhood_idx
  on public.properties (organization_id, city, neighborhood);

create index properties_org_price_idx
  on public.properties (organization_id, price_cents);

create trigger properties_set_updated_at
before update on public.properties
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- contacts
-- ---------------------------------------------------------------------------

create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  wa_id text not null,
  name text,
  phone text,
  email text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint contacts_org_wa_id_unique unique (organization_id, wa_id)
);

create index contacts_organization_id_idx
  on public.contacts (organization_id);

create index contacts_org_phone_idx
  on public.contacts (organization_id, phone);

create trigger contacts_set_updated_at
before update on public.contacts
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- leads
-- ---------------------------------------------------------------------------

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  contact_id uuid not null references public.contacts (id) on delete cascade,
  property_id uuid references public.properties (id) on delete set null,
  status public.lead_status not null default 'new',
  source text not null default 'whatsapp',
  intent text,
  budget_min_cents bigint check (budget_min_cents is null or budget_min_cents >= 0),
  budget_max_cents bigint check (budget_max_cents is null or budget_max_cents >= 0),
  preferred_neighborhoods text[] not null default '{}',
  notes text,
  assigned_user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint leads_budget_range check (
    budget_min_cents is null
    or budget_max_cents is null
    or budget_min_cents <= budget_max_cents
  )
);

create index leads_organization_id_idx
  on public.leads (organization_id);

create index leads_org_status_idx
  on public.leads (organization_id, status);

create index leads_contact_id_idx
  on public.leads (contact_id);

create index leads_assigned_user_id_idx
  on public.leads (assigned_user_id);

create index leads_org_created_at_idx
  on public.leads (organization_id, created_at desc);

create trigger leads_set_updated_at
before update on public.leads
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- conversations
-- ---------------------------------------------------------------------------

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  contact_id uuid not null references public.contacts (id) on delete cascade,
  lead_id uuid references public.leads (id) on delete set null,
  whatsapp_channel_id uuid references public.whatsapp_channels (id) on delete set null,
  status public.conversation_status not null default 'bot',
  assigned_user_id uuid references auth.users (id) on delete set null,
  last_message_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index conversations_organization_id_idx
  on public.conversations (organization_id);

create index conversations_org_status_last_message_idx
  on public.conversations (organization_id, status, last_message_at desc nulls last);

create index conversations_contact_id_idx
  on public.conversations (contact_id);

create index conversations_lead_id_idx
  on public.conversations (lead_id);

create index conversations_assigned_user_id_idx
  on public.conversations (assigned_user_id);

create trigger conversations_set_updated_at
before update on public.conversations
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- messages
-- ---------------------------------------------------------------------------

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  direction public.message_direction not null,
  body text not null,
  provider_message_id text,
  ai_generated boolean not null default false,
  sent_by_user_id uuid references auth.users (id) on delete set null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  constraint messages_org_provider_message_id_unique unique (organization_id, provider_message_id)
);

create index messages_conversation_created_at_idx
  on public.messages (conversation_id, created_at);

create index messages_organization_id_idx
  on public.messages (organization_id);

create index messages_org_created_at_idx
  on public.messages (organization_id, created_at desc);

-- ---------------------------------------------------------------------------
-- appointments
-- ---------------------------------------------------------------------------

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  lead_id uuid not null references public.leads (id) on delete cascade,
  contact_id uuid not null references public.contacts (id) on delete cascade,
  property_id uuid references public.properties (id) on delete set null,
  scheduled_at timestamptz not null,
  status public.appointment_status not null default 'scheduled',
  location text,
  notes text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index appointments_organization_id_idx
  on public.appointments (organization_id);

create index appointments_org_scheduled_at_idx
  on public.appointments (organization_id, scheduled_at);

create index appointments_org_status_idx
  on public.appointments (organization_id, status);

create index appointments_lead_id_idx
  on public.appointments (lead_id);

create trigger appointments_set_updated_at
before update on public.appointments
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- ai_settings (1:1 com organization)
-- ---------------------------------------------------------------------------

create table public.ai_settings (
  organization_id uuid primary key references public.organizations (id) on delete cascade,
  system_prompt text not null default
    'Você é o assistente de atendimento da imobiliária. Qualifique o lead com educação, pergunte bairro, faixa de preço e tipo de imóvel. Se pedirem um corretor humano, sinalize handoff.',
  model text not null default 'gpt-4o-mini',
  temperature numeric(3, 2) not null default 0.40
    check (temperature >= 0 and temperature <= 2),
  handoff_keywords text[] not null default array['corretor', 'humano', 'atendente'],
  is_enabled boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger ai_settings_set_updated_at
before update on public.ai_settings
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- usage_events (métricas / billing futuro)
-- ---------------------------------------------------------------------------

create table public.usage_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  event_type public.usage_event_type not null,
  quantity integer not null default 1 check (quantity > 0),
  metadata jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now())
);

create index usage_events_org_occurred_at_idx
  on public.usage_events (organization_id, occurred_at desc);

create index usage_events_org_event_type_idx
  on public.usage_events (organization_id, event_type, occurred_at desc);

-- ---------------------------------------------------------------------------
-- Integridade cross-tenant (mesmo organization_id entre FKs relacionadas)
-- ---------------------------------------------------------------------------

create or replace function public.assert_same_organization()
returns trigger
language plpgsql
as $$
declare
  expected_org uuid;
begin
  if tg_table_name = 'leads' then
    select organization_id into expected_org from public.contacts where id = new.contact_id;
    if expected_org is distinct from new.organization_id then
      raise exception 'leads.contact_id deve pertencer à mesma organization_id';
    end if;
    if new.property_id is not null then
      select organization_id into expected_org from public.properties where id = new.property_id;
      if expected_org is distinct from new.organization_id then
        raise exception 'leads.property_id deve pertencer à mesma organization_id';
      end if;
    end if;
  elsif tg_table_name = 'conversations' then
    select organization_id into expected_org from public.contacts where id = new.contact_id;
    if expected_org is distinct from new.organization_id then
      raise exception 'conversations.contact_id deve pertencer à mesma organization_id';
    end if;
    if new.lead_id is not null then
      select organization_id into expected_org from public.leads where id = new.lead_id;
      if expected_org is distinct from new.organization_id then
        raise exception 'conversations.lead_id deve pertencer à mesma organization_id';
      end if;
    end if;
    if new.whatsapp_channel_id is not null then
      select organization_id into expected_org
      from public.whatsapp_channels where id = new.whatsapp_channel_id;
      if expected_org is distinct from new.organization_id then
        raise exception 'conversations.whatsapp_channel_id deve pertencer à mesma organization_id';
      end if;
    end if;
  elsif tg_table_name = 'messages' then
    select organization_id into expected_org
    from public.conversations where id = new.conversation_id;
    if expected_org is distinct from new.organization_id then
      raise exception 'messages.conversation_id deve pertencer à mesma organization_id';
    end if;
  elsif tg_table_name = 'appointments' then
    select organization_id into expected_org from public.leads where id = new.lead_id;
    if expected_org is distinct from new.organization_id then
      raise exception 'appointments.lead_id deve pertencer à mesma organization_id';
    end if;
    select organization_id into expected_org from public.contacts where id = new.contact_id;
    if expected_org is distinct from new.organization_id then
      raise exception 'appointments.contact_id deve pertencer à mesma organization_id';
    end if;
    if new.property_id is not null then
      select organization_id into expected_org from public.properties where id = new.property_id;
      if expected_org is distinct from new.organization_id then
        raise exception 'appointments.property_id deve pertencer à mesma organization_id';
      end if;
    end if;
  end if;

  return new;
end;
$$;

create trigger leads_assert_same_organization
before insert or update on public.leads
for each row execute function public.assert_same_organization();

create trigger conversations_assert_same_organization
before insert or update on public.conversations
for each row execute function public.assert_same_organization();

create trigger messages_assert_same_organization
before insert or update on public.messages
for each row execute function public.assert_same_organization();

create trigger appointments_assert_same_organization
before insert or update on public.appointments
for each row execute function public.assert_same_organization();
