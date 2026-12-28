-- Analítica, primera parte: el historial de cada suscripción.
-- `subscriptions` guarda solo el estado de ahora: con él se calcula el MRR de hoy, pero no cuántos
-- equipos se fueron el mes pasado. Cada cambio de estado deja una fila aquí, escrita por un
-- disparador en la misma transacción que el cambio: o están las dos cosas o ninguna.

create table public.suscripcion_cambios (
  id              uuid primary key default gen_random_uuid(),
  team_id         uuid not null references public.teams (id) on delete cascade,
  estado_anterior text check (estado_anterior in ('gratuito', 'pro', 'cancelado', 'impagado')),
  estado          text not null check (estado in ('gratuito', 'pro', 'cancelado', 'impagado')),
  cambiado_at     timestamptz not null default now()
);
-- Las consultas de churn recorren un mes: buscan por fecha y, dentro, por equipo.
create index suscripcion_cambios_fecha_idx on public.suscripcion_cambios (cambiado_at, team_id);
create index suscripcion_cambios_equipo_idx on public.suscripcion_cambios (team_id, cambiado_at desc);

alter table public.suscripcion_cambios enable row level security;
-- Sin política y sin permisos para `anon` ni `authenticated`: solo el servidor la escribe y la lee.
-- Los permisos que la pila concede a cada tabla nueva ya los quitó `20261201100000_claves_de_api.sql`.
grant select, insert on public.suscripcion_cambios to service_role;

create function public.anotar_cambio_de_suscripcion()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.estado is distinct from old.estado then
    insert into public.suscripcion_cambios (team_id, estado_anterior, estado)
    values (new.team_id, case when tg_op = 'UPDATE' then old.estado end, new.estado);
  end if;
  return null;
end;
$$;

-- Un disparador no se llama a mano: solo lo ejecuta la base al cambiar la fila.
revoke execute on function public.anotar_cambio_de_suscripcion() from public, anon, authenticated;

create trigger anotar_cambio_de_suscripcion
  after insert or update of estado on public.subscriptions
  for each row execute function public.anotar_cambio_de_suscripcion();
