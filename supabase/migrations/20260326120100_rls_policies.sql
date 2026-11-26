-- ImobIA — Row Level Security
-- Usuários autenticados só acessam dados das organizações em que são membros.
-- service_role (backend) bypassa RLS por design do Postgres/Supabase —
-- use-a EXCLUSIVAMENTE no servidor, nunca no browser.

-- ---------------------------------------------------------------------------
-- Helpers (SECURITY DEFINER com search_path fixo)
-- ---------------------------------------------------------------------------

create or replace function public.is_org_member(p_organization_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.organization_members m
    where m.organization_id = p_organization_id
      and m.user_id = auth.uid()
  );
$$;

revoke all on function public.is_org_member(uuid) from public;
grant execute on function public.is_org_member(uuid) to authenticated;

create or replace function public.has_org_role(
  p_organization_id uuid,
  p_roles public.member_role[]
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.organization_members m
    where m.organization_id = p_organization_id
      and m.user_id = auth.uid()
      and m.role = any (p_roles)
  );
$$;

revoke all on function public.has_org_role(uuid, public.member_role[]) from public;
grant execute on function public.has_org_role(uuid, public.member_role[]) to authenticated;

comment on function public.is_org_member(uuid) is
  'True se auth.uid() é membro da organization.';
comment on function public.has_org_role(uuid, public.member_role[]) is
  'True se auth.uid() possui um dos papéis informados na organization.';

-- ---------------------------------------------------------------------------
-- Enable RLS
-- ---------------------------------------------------------------------------

alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.whatsapp_channels enable row level security;
alter table public.properties enable row level security;
alter table public.contacts enable row level security;
alter table public.leads enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.appointments enable row level security;
alter table public.ai_settings enable row level security;
alter table public.usage_events enable row level security;

-- ---------------------------------------------------------------------------
-- organizations
-- ---------------------------------------------------------------------------

create policy organizations_select_member
  on public.organizations
  for select
  to authenticated
  using (public.is_org_member(id));

create policy organizations_insert_authenticated
  on public.organizations
  for insert
  to authenticated
  with check (auth.uid() is not null);

create policy organizations_update_owner_admin
  on public.organizations
  for update
  to authenticated
  using (public.has_org_role(id, array['owner', 'admin']::public.member_role[]))
  with check (public.has_org_role(id, array['owner', 'admin']::public.member_role[]));

create policy organizations_delete_owner
  on public.organizations
  for delete
  to authenticated
  using (public.has_org_role(id, array['owner']::public.member_role[]));

-- ---------------------------------------------------------------------------
-- organization_members
-- ---------------------------------------------------------------------------

create policy organization_members_select_same_org
  on public.organization_members
  for select
  to authenticated
  using (public.is_org_member(organization_id));

create policy organization_members_insert_owner_admin
  on public.organization_members
  for insert
  to authenticated
  with check (
    public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[])
    or (
      -- bootstrap: primeiro owner na org recém-criada (ainda sem membros)
      role = 'owner'
      and user_id = auth.uid()
      and not exists (
        select 1
        from public.organization_members existing
        where existing.organization_id = organization_members.organization_id
      )
    )
  );

create policy organization_members_update_owner_admin
  on public.organization_members
  for update
  to authenticated
  using (public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[]))
  with check (public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[]));

create policy organization_members_delete_owner_admin
  on public.organization_members
  for delete
  to authenticated
  using (public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[]));

-- ---------------------------------------------------------------------------
-- whatsapp_channels (somente owner/admin; agents não gerenciam tokens)
-- ---------------------------------------------------------------------------

create policy whatsapp_channels_select_member
  on public.whatsapp_channels
  for select
  to authenticated
  using (public.is_org_member(organization_id));

create policy whatsapp_channels_insert_owner_admin
  on public.whatsapp_channels
  for insert
  to authenticated
  with check (public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[]));

create policy whatsapp_channels_update_owner_admin
  on public.whatsapp_channels
  for update
  to authenticated
  using (public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[]))
  with check (public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[]));

create policy whatsapp_channels_delete_owner_admin
  on public.whatsapp_channels
  for delete
  to authenticated
  using (public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[]));

-- ---------------------------------------------------------------------------
-- properties
-- ---------------------------------------------------------------------------

create policy properties_select_member
  on public.properties
  for select
  to authenticated
  using (public.is_org_member(organization_id));

create policy properties_insert_owner_admin
  on public.properties
  for insert
  to authenticated
  with check (public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[]));

create policy properties_update_owner_admin
  on public.properties
  for update
  to authenticated
  using (public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[]))
  with check (public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[]));

create policy properties_delete_owner_admin
  on public.properties
  for delete
  to authenticated
  using (public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[]));

-- ---------------------------------------------------------------------------
-- contacts / leads / conversations / messages / appointments
-- agents leem e escrevem (inbox); deletes restritos
-- ---------------------------------------------------------------------------

create policy contacts_select_member
  on public.contacts for select to authenticated
  using (public.is_org_member(organization_id));

create policy contacts_insert_member
  on public.contacts for insert to authenticated
  with check (public.is_org_member(organization_id));

create policy contacts_update_member
  on public.contacts for update to authenticated
  using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));

create policy contacts_delete_owner_admin
  on public.contacts for delete to authenticated
  using (public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[]));

create policy leads_select_member
  on public.leads for select to authenticated
  using (public.is_org_member(organization_id));

create policy leads_insert_member
  on public.leads for insert to authenticated
  with check (public.is_org_member(organization_id));

create policy leads_update_member
  on public.leads for update to authenticated
  using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));

create policy leads_delete_owner_admin
  on public.leads for delete to authenticated
  using (public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[]));

create policy conversations_select_member
  on public.conversations for select to authenticated
  using (public.is_org_member(organization_id));

create policy conversations_insert_member
  on public.conversations for insert to authenticated
  with check (public.is_org_member(organization_id));

create policy conversations_update_member
  on public.conversations for update to authenticated
  using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));

create policy conversations_delete_owner_admin
  on public.conversations for delete to authenticated
  using (public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[]));

create policy messages_select_member
  on public.messages for select to authenticated
  using (public.is_org_member(organization_id));

create policy messages_insert_member
  on public.messages for insert to authenticated
  with check (public.is_org_member(organization_id));

create policy messages_update_member
  on public.messages for update to authenticated
  using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));

create policy messages_delete_owner_admin
  on public.messages for delete to authenticated
  using (public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[]));

create policy appointments_select_member
  on public.appointments for select to authenticated
  using (public.is_org_member(organization_id));

create policy appointments_insert_member
  on public.appointments for insert to authenticated
  with check (public.is_org_member(organization_id));

create policy appointments_update_member
  on public.appointments for update to authenticated
  using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));

create policy appointments_delete_owner_admin
  on public.appointments for delete to authenticated
  using (public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[]));

-- ---------------------------------------------------------------------------
-- ai_settings — leitura membros; escrita owner/admin
-- ---------------------------------------------------------------------------

create policy ai_settings_select_member
  on public.ai_settings for select to authenticated
  using (public.is_org_member(organization_id));

create policy ai_settings_insert_owner_admin
  on public.ai_settings for insert to authenticated
  with check (public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[]));

create policy ai_settings_update_owner_admin
  on public.ai_settings for update to authenticated
  using (public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[]))
  with check (public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[]));

create policy ai_settings_delete_owner
  on public.ai_settings for delete to authenticated
  using (public.has_org_role(organization_id, array['owner']::public.member_role[]));

-- ---------------------------------------------------------------------------
-- usage_events — leitura owner/admin; inserts tipicamente via service_role
-- ---------------------------------------------------------------------------

create policy usage_events_select_owner_admin
  on public.usage_events for select to authenticated
  using (public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[]));

-- Sem policy de INSERT/UPDATE/DELETE para authenticated:
-- webhooks e jobs no servidor usam service_role (bypass RLS).
