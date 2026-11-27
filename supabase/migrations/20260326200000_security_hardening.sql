-- ImobIA — hardening pós-auditoria
-- 1) Token WhatsApp: authenticated NÃO pode SELECT access_token_encrypted
-- 2) Quotas por organização
-- 3) audit_logs

-- ---------------------------------------------------------------------------
-- Coluna write-only para token (client autenticado)
-- ---------------------------------------------------------------------------

revoke all on table public.whatsapp_channels from anon;
revoke all on table public.whatsapp_channels from authenticated;

grant select (
  id,
  organization_id,
  phone_number_id,
  waba_id,
  display_phone,
  is_active,
  created_at,
  updated_at
) on table public.whatsapp_channels to authenticated;

grant insert (
  id,
  organization_id,
  phone_number_id,
  waba_id,
  display_phone,
  access_token_encrypted,
  is_active
) on table public.whatsapp_channels to authenticated;

grant update (
  phone_number_id,
  waba_id,
  display_phone,
  access_token_encrypted,
  is_active
) on table public.whatsapp_channels to authenticated;

grant delete on table public.whatsapp_channels to authenticated;

-- service_role (Supabase) mantém acesso total via bypass + grants padrão do role

comment on column public.whatsapp_channels.access_token_encrypted is
  'Write-only para role authenticated (sem SELECT). Somente service_role/backend lê.';

-- ---------------------------------------------------------------------------
-- Quotas mensais por organização
-- ---------------------------------------------------------------------------

create table public.organization_quotas (
  organization_id uuid primary key references public.organizations (id) on delete cascade,
  monthly_ai_completions integer not null default 1000 check (monthly_ai_completions >= 0),
  monthly_whatsapp_outbound integer not null default 5000 check (monthly_whatsapp_outbound >= 0),
  monthly_whatsapp_inbound integer not null default 10000 check (monthly_whatsapp_inbound >= 0),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger organization_quotas_set_updated_at
before update on public.organization_quotas
for each row execute function public.set_updated_at();

alter table public.organization_quotas enable row level security;

create policy organization_quotas_select_owner_admin
  on public.organization_quotas
  for select
  to authenticated
  using (public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[]));

create policy organization_quotas_update_owner
  on public.organization_quotas
  for update
  to authenticated
  using (public.has_org_role(organization_id, array['owner']::public.member_role[]))
  with check (public.has_org_role(organization_id, array['owner']::public.member_role[]));

-- Seed quotas para orgs existentes
insert into public.organization_quotas (organization_id)
select id from public.organizations
on conflict (organization_id) do nothing;

create or replace function public.ensure_organization_quotas()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.organization_quotas (organization_id)
  values (new.id)
  on conflict (organization_id) do nothing;
  return new;
end;
$$;

drop trigger if exists organizations_ensure_quotas on public.organizations;
create trigger organizations_ensure_quotas
after insert on public.organizations
for each row execute function public.ensure_organization_quotas();

-- ---------------------------------------------------------------------------
-- Audit logs
-- ---------------------------------------------------------------------------

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations (id) on delete set null,
  actor_user_id uuid references auth.users (id) on delete set null,
  action text not null,
  resource_type text,
  resource_id text,
  severity text not null default 'info'
    check (severity in ('debug', 'info', 'warn', 'error', 'critical')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index audit_logs_org_created_at_idx
  on public.audit_logs (organization_id, created_at desc);

create index audit_logs_action_created_at_idx
  on public.audit_logs (action, created_at desc);

alter table public.audit_logs enable row level security;

-- Leitura: owner/admin da org. Escrita: apenas service_role (sem policy insert authenticated).
create policy audit_logs_select_owner_admin
  on public.audit_logs
  for select
  to authenticated
  using (
    organization_id is not null
    and public.has_org_role(organization_id, array['owner', 'admin']::public.member_role[])
  );

-- ---------------------------------------------------------------------------
-- Impede “roubo” de canal WhatsApp via update de organization_id
-- ---------------------------------------------------------------------------

create or replace function public.prevent_whatsapp_org_reassign()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'UPDATE' and new.organization_id is distinct from old.organization_id then
    raise exception 'whatsapp_channels.organization_id é imutável';
  end if;
  return new;
end;
$$;

drop trigger if exists whatsapp_channels_prevent_org_reassign on public.whatsapp_channels;
create trigger whatsapp_channels_prevent_org_reassign
before update on public.whatsapp_channels
for each row execute function public.prevent_whatsapp_org_reassign();
