-- Webhooks entrantes: la tabla de eventos ya vistos y la función que, en una sola transacción,
-- anota el evento y crea la sugerencia. Si el evento ya estaba, no crea nada.

create table public.webhook_events (
  proveedor   text not null check (char_length(proveedor) between 1 and 40),
  evento_id   text not null check (char_length(evento_id) between 1 and 255),
  tipo        text not null check (char_length(tipo) between 1 and 80),
  recibido_at timestamptz not null default now(),
  primary key (proveedor, evento_id)
);
alter table public.webhook_events enable row level security;
-- Sin política y sin GRANT para `authenticated`: solo el servidor la toca.
grant select, insert, delete on public.webhook_events to service_role;
-- La función comprueba que el equipo existe: corre como service_role y necesita leer `teams`.
grant select on public.teams to service_role;

create function public.registrar_sugerencia_externa(
  p_proveedor text,
  p_evento_id text,
  p_tipo      text,
  p_team_id   uuid,
  p_titulo    text,
  p_etiquetas text[],
  p_origen    text
)
returns table (resultado text, sugerencia_id uuid)
language plpgsql
set search_path = ''
as $$
declare
  nueva uuid;
  visto int;
begin
  insert into public.webhook_events (proveedor, evento_id, tipo)
  values (p_proveedor, p_evento_id, p_tipo)
  on conflict do nothing;
  get diagnostics visto = row_count;
  if visto = 0 then
    return query select 'repetido'::text, null::uuid;
    return;
  end if;

  if not exists (select 1 from public.teams where id = p_team_id) then
    return query select 'equipo-desconocido'::text, null::uuid;
    return;
  end if;

  insert into public.sugerencias (team_id, titulo, etiquetas, origen)
  values (p_team_id, p_titulo, p_etiquetas, p_origen)
  returning id into nueva;
  return query select 'creado'::text, nueva;
end;
$$;

revoke execute on function public.registrar_sugerencia_externa(text, text, text, uuid, text, text[], text)
  from public, anon, authenticated;
grant execute on function public.registrar_sugerencia_externa(text, text, text, uuid, text, text[], text)
  to service_role;
