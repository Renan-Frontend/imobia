-- ImobIA — validação de relacionamentos, isolamento e RLS
-- Esperado: todas as asserções passam (raise exception se falhar).

do $$
declare
  orphan_count integer;
  cross_tenant integer;
  horizon_visible integer;
  atlas_visible integer;
  rls_enabled_count integer;
begin
  -- 1) Contagens mínimas do seed
  if (select count(*) from public.organizations) < 2 then
    raise exception 'FAIL: esperado >= 2 organizations';
  end if;
  if (select count(*) from public.organization_members) < 4 then
    raise exception 'FAIL: esperado >= 4 organization_members';
  end if;
  if (select count(*) from public.properties) < 3 then
    raise exception 'FAIL: esperado >= 3 properties';
  end if;
  if (select count(*) from public.conversations) < 2 then
    raise exception 'FAIL: esperado >= 2 conversations';
  end if;

  -- 2) FKs órfãs (não devem existir)
  select count(*) into orphan_count
  from public.organization_members m
  left join public.organizations o on o.id = m.organization_id
  where o.id is null;
  if orphan_count > 0 then
    raise exception 'FAIL: organization_members órfãos: %', orphan_count;
  end if;

  select count(*) into orphan_count
  from public.leads l
  left join public.contacts c on c.id = l.contact_id
  where c.id is null;
  if orphan_count > 0 then
    raise exception 'FAIL: leads sem contact: %', orphan_count;
  end if;

  select count(*) into orphan_count
  from public.messages m
  left join public.conversations c on c.id = m.conversation_id
  where c.id is null;
  if orphan_count > 0 then
    raise exception 'FAIL: messages sem conversation: %', orphan_count;
  end if;

  select count(*) into orphan_count
  from public.appointments a
  left join public.leads l on l.id = a.lead_id
  where l.id is null;
  if orphan_count > 0 then
    raise exception 'FAIL: appointments sem lead: %', orphan_count;
  end if;

  -- 3) Isolamento organization_id entre entidades relacionadas
  select count(*) into cross_tenant
  from public.leads l
  join public.contacts c on c.id = l.contact_id
  where l.organization_id <> c.organization_id;
  if cross_tenant > 0 then
    raise exception 'FAIL: leads/contacts cross-tenant: %', cross_tenant;
  end if;

  select count(*) into cross_tenant
  from public.conversations v
  join public.contacts c on c.id = v.contact_id
  where v.organization_id <> c.organization_id;
  if cross_tenant > 0 then
    raise exception 'FAIL: conversations/contacts cross-tenant: %', cross_tenant;
  end if;

  select count(*) into cross_tenant
  from public.messages m
  join public.conversations v on v.id = m.conversation_id
  where m.organization_id <> v.organization_id;
  if cross_tenant > 0 then
    raise exception 'FAIL: messages/conversations cross-tenant: %', cross_tenant;
  end if;

  select count(*) into cross_tenant
  from public.appointments a
  join public.leads l on l.id = a.lead_id
  where a.organization_id <> l.organization_id;
  if cross_tenant > 0 then
    raise exception 'FAIL: appointments/leads cross-tenant: %', cross_tenant;
  end if;

  select count(*) into cross_tenant
  from public.leads l
  join public.properties p on p.id = l.property_id
  where l.property_id is not null
    and l.organization_id <> p.organization_id;
  if cross_tenant > 0 then
    raise exception 'FAIL: leads/properties cross-tenant: %', cross_tenant;
  end if;

  -- 4) RLS habilitado em todas as tabelas de negócio
  select count(*) into rls_enabled_count
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relkind = 'r'
    and c.relname in (
      'organizations',
      'organization_members',
      'whatsapp_channels',
      'properties',
      'contacts',
      'leads',
      'conversations',
      'messages',
      'appointments',
      'ai_settings',
      'usage_events'
    )
    and c.relrowsecurity = true;

  if rls_enabled_count <> 11 then
    raise exception 'FAIL: RLS esperado em 11 tabelas, encontrado %', rls_enabled_count;
  end if;

  -- 5) Simula JWT de owner Horizon e verifica isolamento
  perform set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111101', true);
  perform set_config('role', 'authenticated', true);

  -- Como SECURITY DEFINER helpers usam auth.uid(), testamos via helpers + contagens
  -- sob force row level security no papel atual é limitado em session superuser.
  -- Validamos helpers de membership diretamente:

  if not public.is_org_member('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1') then
    raise exception 'FAIL: owner Horizon deveria ser membro da Horizon';
  end if;

  if public.is_org_member('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2') then
    raise exception 'FAIL: owner Horizon NÃO deveria ser membro da Atlas';
  end if;

  -- Com JWT da Horizon + role authenticated, RLS deve ocultar Atlas
  select count(*) into horizon_visible
  from public.properties
  where organization_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1';

  select count(*) into atlas_visible
  from public.properties
  where organization_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2';

  if horizon_visible < 1 then
    raise exception 'FAIL: owner Horizon deveria ver properties da Horizon (got %)',
      horizon_visible;
  end if;

  if atlas_visible <> 0 then
    raise exception 'FAIL: RLS vazou properties da Atlas para owner Horizon (got %)',
      atlas_visible;
  end if;

  -- Volta a superuser/bypass para conferir que o seed da Atlas existe
  perform set_config('role', 'postgres', true);
  reset role;

  select count(*) into atlas_visible
  from public.properties
  where organization_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2';

  if atlas_visible < 1 then
    raise exception 'FAIL: seed de properties da Atlas incompleto (got %)', atlas_visible;
  end if;

  -- 6) Trigger bloqueia insert cross-tenant
  begin
    insert into public.leads (
      organization_id,
      contact_id,
      status,
      source
    ) values (
      'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
      'bb400000-0000-0000-0000-0000000000c1', -- contact da Atlas
      'new',
      'test'
    );
    raise exception 'FAIL: insert cross-tenant em leads deveria falhar';
  exception
    when others then
      if sqlerrm like 'FAIL:%' then
        raise;
      end if;
      -- esperado: assert_same_organization
      null;
  end;

  raise notice 'OK: relacionamentos, isolamento e RLS validados.';
end;
$$;
