-- ImobIA — dados fictícios para desenvolvimento / testes
-- Dois tenants isolados. Tokens WhatsApp são placeholders (ciphertext fake).
-- NÃO use estes dados em produção.

-- Usuários de teste (auth.users). Em projetos Supabase reais, o CLI aplica
-- este seed com privilégios suficientes. Senha local: "password123"
-- (hash bcrypt gerado para testes).

create extension if not exists "pgcrypto";

-- Limpa em ordem reversa de dependências (idempotente para re-seed local)
truncate table
  public.usage_events,
  public.appointments,
  public.messages,
  public.conversations,
  public.leads,
  public.contacts,
  public.properties,
  public.ai_settings,
  public.whatsapp_channels,
  public.organization_members,
  public.organizations
cascade;

-- ---------------------------------------------------------------------------
-- Auth users (IDs fixos para reproducibilidade)
-- ---------------------------------------------------------------------------

-- Remove usuários de seed anteriores (se existirem)
delete from auth.users
where id in (
  '11111111-1111-1111-1111-111111111101',
  '11111111-1111-1111-1111-111111111102',
  '22222222-2222-2222-2222-222222222201',
  '22222222-2222-2222-2222-222222222202'
);

insert into auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  confirmation_token,
  recovery_token,
  email_change_token_new,
  email_change
)
values
  (
    '00000000-0000-0000-0000-000000000000',
    '11111111-1111-1111-1111-111111111101',
    'authenticated',
    'authenticated',
    'owner@horizon.imobia.test',
    crypt('password123', gen_salt('bf')),
    timezone('utc', now()),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Ana Horizon"}'::jsonb,
    timezone('utc', now()),
    timezone('utc', now()),
    '',
    '',
    '',
    ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '11111111-1111-1111-1111-111111111102',
    'authenticated',
    'authenticated',
    'agent@horizon.imobia.test',
    crypt('password123', gen_salt('bf')),
    timezone('utc', now()),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Bruno Corretor"}'::jsonb,
    timezone('utc', now()),
    timezone('utc', now()),
    '',
    '',
    '',
    ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '22222222-2222-2222-2222-222222222201',
    'authenticated',
    'authenticated',
    'owner@atlas.imobia.test',
    crypt('password123', gen_salt('bf')),
    timezone('utc', now()),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Carla Atlas"}'::jsonb,
    timezone('utc', now()),
    timezone('utc', now()),
    '',
    '',
    '',
    ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '22222222-2222-2222-2222-222222222202',
    'authenticated',
    'authenticated',
    'agent@atlas.imobia.test',
    crypt('password123', gen_salt('bf')),
    timezone('utc', now()),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Diego Atlas"}'::jsonb,
    timezone('utc', now()),
    timezone('utc', now()),
    '',
    '',
    '',
    ''
  );

-- ---------------------------------------------------------------------------
-- Organizations
-- ---------------------------------------------------------------------------

insert into public.organizations (id, name, slug, timezone, phone)
values
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
    'Horizon Imóveis',
    'horizon-imoveis',
    'America/Sao_Paulo',
    '+5511999990001'
  ),
  (
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2',
    'Atlas Residencial',
    'atlas-residencial',
    'America/Sao_Paulo',
    '+5511999990002'
  );

insert into public.organization_members (id, organization_id, user_id, role)
values
  (
    'a1000000-0000-0000-0000-000000000001',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
    '11111111-1111-1111-1111-111111111101',
    'owner'
  ),
  (
    'a1000000-0000-0000-0000-000000000002',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
    '11111111-1111-1111-1111-111111111102',
    'agent'
  ),
  (
    'b2000000-0000-0000-0000-000000000001',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2',
    '22222222-2222-2222-2222-222222222201',
    'owner'
  ),
  (
    'b2000000-0000-0000-0000-000000000002',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2',
    '22222222-2222-2222-2222-222222222202',
    'agent'
  );

-- ---------------------------------------------------------------------------
-- WhatsApp + AI
-- ---------------------------------------------------------------------------

insert into public.whatsapp_channels (
  id,
  organization_id,
  phone_number_id,
  waba_id,
  display_phone,
  access_token_encrypted,
  is_active
)
values
  (
    'aa100000-0000-0000-0000-0000000000a1',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
    'phone_number_id_horizon_test',
    'waba_horizon_test',
    '+5511988880001',
    'enc:test_only_not_a_real_token_horizon',
    true
  ),
  (
    'bb200000-0000-0000-0000-0000000000a2',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2',
    'phone_number_id_atlas_test',
    'waba_atlas_test',
    '+5511988880002',
    'enc:test_only_not_a_real_token_atlas',
    true
  );

insert into public.ai_settings (organization_id, system_prompt, model, temperature)
values
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
    'Você atende pela Horizon Imóveis em São Paulo. Seja objetivo e peça bairro, orçamento e tipo de imóvel.',
    'gpt-4o-mini',
    0.35
  ),
  (
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2',
    'Você atende pela Atlas Residencial. Foque em apartamentos e casas na zona sul. Ofereça handoff se pedirem corretor.',
    'gpt-4o-mini',
    0.40
  );

-- ---------------------------------------------------------------------------
-- Properties
-- ---------------------------------------------------------------------------

insert into public.properties (
  id,
  organization_id,
  title,
  property_type,
  status,
  neighborhood,
  city,
  state,
  price_cents,
  bedrooms,
  bathrooms,
  area_m2,
  description
)
values
  (
    'aa300000-0000-0000-0000-0000000000b1',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
    'Apto 2 dorms Pinheiros',
    'apartment',
    'available',
    'Pinheiros',
    'São Paulo',
    'SP',
    85000000,
    2,
    2,
    68.5,
    'Apartamento reformado próximo à Faria Lima.'
  ),
  (
    'aa300000-0000-0000-0000-0000000000b2',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
    'Casa 3 dorms Vila Madalena',
    'house',
    'available',
    'Vila Madalena',
    'São Paulo',
    'SP',
    145000000,
    3,
    3,
    180.0,
    'Casa com quintal e vaga.'
  ),
  (
    'bb300000-0000-0000-0000-0000000000b1',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2',
    'Apto 1 dorm Moema',
    'apartment',
    'available',
    'Moema',
    'São Paulo',
    'SP',
    62000000,
    1,
    1,
    42.0,
    'Studio mobiliado perto do parque.'
  );

-- ---------------------------------------------------------------------------
-- Contacts / leads / conversations / messages
-- ---------------------------------------------------------------------------

insert into public.contacts (id, organization_id, wa_id, name, phone, email)
values
  (
    'aa400000-0000-0000-0000-0000000000c1',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
    '5511911111111',
    'Mariana Lead',
    '+5511911111111',
    'mariana@example.com'
  ),
  (
    'bb400000-0000-0000-0000-0000000000c1',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2',
    '5511922222222',
    'Pedro Lead',
    '+5511922222222',
    'pedro@example.com'
  );

insert into public.leads (
  id,
  organization_id,
  contact_id,
  property_id,
  status,
  source,
  intent,
  budget_min_cents,
  budget_max_cents,
  preferred_neighborhoods,
  assigned_user_id
)
values
  (
    'aa500000-0000-0000-0000-0000000000d1',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
    'aa400000-0000-0000-0000-0000000000c1',
    'aa300000-0000-0000-0000-0000000000b1',
    'qualifying',
    'whatsapp',
    'rent_or_buy',
    70000000,
    90000000,
    array['Pinheiros', 'Vila Madalena'],
    '11111111-1111-1111-1111-111111111102'
  ),
  (
    'bb500000-0000-0000-0000-0000000000d1',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2',
    'bb400000-0000-0000-0000-0000000000c1',
    'bb300000-0000-0000-0000-0000000000b1',
    'new',
    'whatsapp',
    'buy',
    50000000,
    70000000,
    array['Moema'],
    null
  );

insert into public.conversations (
  id,
  organization_id,
  contact_id,
  lead_id,
  whatsapp_channel_id,
  status,
  assigned_user_id,
  last_message_at
)
values
  (
    'aa600000-0000-0000-0000-0000000000e1',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
    'aa400000-0000-0000-0000-0000000000c1',
    'aa500000-0000-0000-0000-0000000000d1',
    'aa100000-0000-0000-0000-0000000000a1',
    'bot',
    null,
    timezone('utc', now()) - interval '2 minutes'
  ),
  (
    'bb600000-0000-0000-0000-0000000000e1',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2',
    'bb400000-0000-0000-0000-0000000000c1',
    'bb500000-0000-0000-0000-0000000000d1',
    'bb200000-0000-0000-0000-0000000000a2',
    'human',
    '22222222-2222-2222-2222-222222222202',
    timezone('utc', now()) - interval '5 minutes'
  );

insert into public.messages (
  id,
  organization_id,
  conversation_id,
  direction,
  body,
  provider_message_id,
  ai_generated,
  created_at
)
values
  (
    'aa700000-0000-0000-0000-0000000000f1',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
    'aa600000-0000-0000-0000-0000000000e1',
    'inbound',
    'Oi, tem apartamento em Pinheiros?',
    'wamid.horizon.inbound.1',
    false,
    timezone('utc', now()) - interval '3 minutes'
  ),
  (
    'aa700000-0000-0000-0000-0000000000f2',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
    'aa600000-0000-0000-0000-0000000000e1',
    'outbound',
    'Oi Mariana! Temos opções em Pinheiros. Qual sua faixa de preço?',
    'wamid.horizon.outbound.1',
    true,
    timezone('utc', now()) - interval '2 minutes'
  ),
  (
    'bb700000-0000-0000-0000-0000000000f1',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2',
    'bb600000-0000-0000-0000-0000000000e1',
    'inbound',
    'Quero falar com um corretor sobre Moema.',
    'wamid.atlas.inbound.1',
    false,
    timezone('utc', now()) - interval '6 minutes'
  ),
  (
    'bb700000-0000-0000-0000-0000000000f2',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2',
    'bb600000-0000-0000-0000-0000000000e1',
    'outbound',
    'Claro! Vou te conectar com um corretor da Atlas.',
    'wamid.atlas.outbound.1',
    true,
    timezone('utc', now()) - interval '5 minutes'
  );

insert into public.appointments (
  id,
  organization_id,
  lead_id,
  contact_id,
  property_id,
  scheduled_at,
  status,
  location,
  notes,
  created_by
)
values
  (
    'aa800000-0000-0000-0000-0000000000a1',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
    'aa500000-0000-0000-0000-0000000000d1',
    'aa400000-0000-0000-0000-0000000000c1',
    'aa300000-0000-0000-0000-0000000000b1',
    timezone('utc', now()) + interval '2 days',
    'scheduled',
    'Pinheiros — visita presencial',
    'Lead pediu visita no fim de semana.',
    '11111111-1111-1111-1111-111111111102'
  );

insert into public.usage_events (
  id,
  organization_id,
  event_type,
  quantity,
  metadata,
  occurred_at
)
values
  (
    'aa900000-0000-0000-0000-000000000011',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
    'whatsapp_inbound',
    1,
    '{"provider_message_id":"wamid.horizon.inbound.1"}'::jsonb,
    timezone('utc', now()) - interval '3 minutes'
  ),
  (
    'aa900000-0000-0000-0000-000000000012',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
    'ai_completion',
    1,
    '{"model":"gpt-4o-mini"}'::jsonb,
    timezone('utc', now()) - interval '2 minutes'
  ),
  (
    'bb900000-0000-0000-0000-000000000011',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2',
    'handoff',
    1,
    '{"conversation_id":"bb600000-0000-0000-0000-0000000000e1"}'::jsonb,
    timezone('utc', now()) - interval '5 minutes'
  );
