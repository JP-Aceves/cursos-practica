-- Claves de API por equipo para la API pública /api/v1.
-- La clave completa se enseña una vez, al crearla; aquí solo se guarda el prefijo (para
-- encontrar la fila) y el SHA-256 del secreto. Quien lee la API es una máquina sin sesión:
-- el servidor entra con la clave secreta de Supabase, que se salta RLS, y filtra por el equipo
-- que dice la fila de esta tabla. Por eso service_role necesita su GRANT explícito.

-- Aun con auto_expose_new_tables = false, cada tabla nueva de public nace con TRUNCATE,
-- REFERENCES, TRIGGER y MAINTAIN para anon, authenticated y service_role. Ninguno hace falta,
-- y TRUNCATE no pasa por RLS: vacía la tabla entera. Se quitan de las tablas que ya existen y
-- de las que creen las migraciones siguientes; cada tabla concede después solo lo que usa.
alter default privileges in schema public
  revoke truncate, references, trigger, maintain on tables from anon, authenticated, service_role;
revoke truncate, references, trigger, maintain on all tables in schema public
  from anon, authenticated, service_role;

create table public.api_keys (
  id          uuid primary key default gen_random_uuid(),
  team_id     uuid not null references public.teams (id) on delete cascade,
  nombre      text not null check (char_length(nombre) between 1 and 80),
  prefijo     text not null unique check (prefijo ~ '^[A-Za-z0-9_-]{12}$'),
  hash        text not null check (hash ~ '^[0-9a-f]{64}$'),
  creada_por  uuid not null references auth.users (id),
  created_at  timestamptz not null default now(),
  revocada_at timestamptz
);
create index api_keys_team_idx on public.api_keys (team_id);

alter table public.api_keys enable row level security;

-- El admin ve las claves de su equipo, sin la columna `hash`, y puede revocarlas.
grant select (id, team_id, nombre, prefijo, created_at, revocada_at)
  on public.api_keys to authenticated;
grant update (revocada_at) on public.api_keys to authenticated;
grant select, insert on public.api_keys to service_role;

create policy "el admin ve las claves de su equipo" on public.api_keys
  for select to authenticated
  using (team_id in (select privado.mis_equipos_admin()));

create policy "el admin revoca las claves de su equipo" on public.api_keys
  for update to authenticated
  using (team_id in (select privado.mis_equipos_admin()))
  with check (team_id in (select privado.mis_equipos_admin()));

-- Una sugerencia que no viene de la web no tiene autor ni usuario: `autor_id` admite nulo
-- salvo en la web, y `origen` dice por dónde entró.
alter table public.sugerencias alter column autor_id drop not null;
alter table public.sugerencias
  add column origen text not null default 'web'
    check (origen in ('web', 'api', 'formulario'));
alter table public.sugerencias
  add constraint sugerencias_autor_segun_origen check (autor_id is not null or origen <> 'web');

-- Una vista guarda las columnas que tenía `s.*` al crearla: `origen` no aparece hasta rehacerla.
drop view public.sugerencias_con_votos;
create view public.sugerencias_con_votos
  with (security_invoker = true) as
  select s.*, (select count(*) from public.votos v where v.sugerencia_id = s.id)::int as votos
  from public.sugerencias s;
grant select on public.sugerencias_con_votos to authenticated, service_role;

-- La API crea y lee sugerencias con la clave secreta (service_role).
-- `select` ya lo concede 20261122130000_lectura_del_servidor (módulo 04).
grant insert on public.sugerencias to service_role;
grant select on public.votos to service_role;

-- Dos sugerencias vivas con el mismo título en un equipo son un duplicado: la API responde 409.
create unique index sugerencias_titulo_vivo_idx
  on public.sugerencias (team_id, lower(titulo))
  where not archivada;
