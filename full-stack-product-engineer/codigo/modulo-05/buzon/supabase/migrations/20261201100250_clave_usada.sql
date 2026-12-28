-- Cuándo se usó una clave por última vez. La anota la API después de responder.
alter table public.api_keys add column usada_at timestamptz;
grant select (usada_at) on public.api_keys to authenticated;
grant update (usada_at) on public.api_keys to service_role;
