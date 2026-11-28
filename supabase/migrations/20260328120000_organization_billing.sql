-- ImobIA — billing / plano por organização (gateway depois)

alter table public.organizations
  add column if not exists account_type text
    check (account_type is null or account_type in ('agency', 'agent')),
  add column if not exists cnpj text,
  add column if not exists plan_id text
    check (plan_id is null or plan_id in ('starter', 'professional', 'enterprise')),
  add column if not exists plan_status text
    check (plan_status is null or plan_status in ('active', 'trialing', 'pending'));

comment on column public.organizations.account_type is
  'agency = imobiliária; agent = corretor autônomo';
comment on column public.organizations.plan_id is
  'Plano comercial escolhido no signup (gateway depois).';
comment on column public.organizations.plan_status is
  'Status comercial da assinatura.';
