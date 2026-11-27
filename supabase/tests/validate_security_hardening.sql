-- Validação pós-hardening: token write-only, quotas, audit_logs

do $$
declare
  can_select_token boolean;
  quotas_count integer;
  rls_audit boolean;
begin
  -- authenticated NÃO deve ter SELECT em access_token_encrypted
  select has_column_privilege('authenticated', 'public.whatsapp_channels', 'access_token_encrypted', 'SELECT')
    into can_select_token;

  if can_select_token then
    raise exception 'FAIL: authenticated ainda pode SELECT access_token_encrypted';
  end if;

  if not has_column_privilege('authenticated', 'public.whatsapp_channels', 'phone_number_id', 'SELECT') then
    raise exception 'FAIL: authenticated deveria SELECT phone_number_id';
  end if;

  if not has_column_privilege('authenticated', 'public.whatsapp_channels', 'access_token_encrypted', 'INSERT')
     and not has_column_privilege('authenticated', 'public.whatsapp_channels', 'access_token_encrypted', 'UPDATE') then
    raise exception 'FAIL: authenticated deveria poder escrever access_token_encrypted';
  end if;

  select count(*) into quotas_count from public.organization_quotas;
  if quotas_count < 2 then
    raise exception 'FAIL: organization_quotas deveria existir para os tenants do seed (got %)', quotas_count;
  end if;

  select c.relrowsecurity into rls_audit
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relname = 'audit_logs';

  if coalesce(rls_audit, false) is not true then
    raise exception 'FAIL: audit_logs sem RLS';
  end if;

  raise notice 'OK: hardening de segurança validado.';
end;
$$;
