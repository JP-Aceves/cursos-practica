-- Un evento repetido devuelve la sugerencia que creó la primera vez: quien reintenta puede
-- volver a avisar de ella sin crear otra. `webhook_events` guarda ahora esa sugerencia.
alter table public.webhook_events
  add column sugerencia_id uuid references public.sugerencias (id) on delete set null;
grant update (sugerencia_id) on public.webhook_events to service_role;

create or replace function public.registrar_sugerencia_externa(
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
  previa uuid;
begin
  insert into public.webhook_events (proveedor, evento_id, tipo)
  values (p_proveedor, p_evento_id, p_tipo)
  on conflict do nothing;
  get diagnostics visto = row_count;
  if visto = 0 then
    select e.sugerencia_id into previa from public.webhook_events e
      where e.proveedor = p_proveedor and e.evento_id = p_evento_id;
    return query select 'repetido'::text, previa;
    return;
  end if;

  if not exists (select 1 from public.teams where id = p_team_id) then
    return query select 'equipo-desconocido'::text, null::uuid;
    return;
  end if;

  insert into public.sugerencias (team_id, titulo, etiquetas, origen)
  values (p_team_id, p_titulo, p_etiquetas, p_origen)
  returning id into nueva;
  update public.webhook_events e set sugerencia_id = nueva
    where e.proveedor = p_proveedor and e.evento_id = p_evento_id;
  return query select 'creado'::text, nueva;
end;
$$;
