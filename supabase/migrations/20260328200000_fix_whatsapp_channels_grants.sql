-- Grants compatíveis com PostgREST (evita "permission denied for table").
-- Token: authenticated pode escrever, mas NÃO ler access_token_encrypted.

revoke all on table public.whatsapp_channels from anon;

grant select, insert, update, delete on table public.whatsapp_channels to authenticated;

revoke select (access_token_encrypted) on table public.whatsapp_channels from authenticated;
