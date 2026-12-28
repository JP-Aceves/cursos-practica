-- Cada llamada al modelo deja una fila con sus tokens: de ahí sale el tope diario por equipo y,
-- más adelante, el coste. `ejecucion` es el id de la ejecución de Inngest: si el paso se
-- repite, la segunda fila choca con la primera y no se cuenta dos veces.

create table public.usos_ia (
  id             uuid primary key default gen_random_uuid(),
  team_id        uuid not null references public.teams (id) on delete cascade,
  sugerencia_id  uuid not null references public.sugerencias (id) on delete cascade,
  ejecucion      text not null unique,
  tokens_entrada integer not null check (tokens_entrada >= 0),
  tokens_salida  integer not null check (tokens_salida >= 0),
  created_at     timestamptz not null default now()
);
create index usos_ia_team_dia_idx on public.usos_ia (team_id, created_at desc);

alter table public.usos_ia enable row level security;
-- Sin política y sin GRANT para `authenticated`: solo el servidor la lee y la escribe.
grant select, insert on public.usos_ia to service_role;
