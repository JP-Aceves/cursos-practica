-- Esquema del Buzón de sugerencias: equipos, pertenencias con rol, sugerencias,
-- votos y la copia del estado de la suscripción.
-- Cada tabla nace con RLS activada y sin permiso de lectura ni escritura: de momento nadie
-- entra. Quedan TRUNCATE, REFERENCES, TRIGGER y MAINTAIN, que quita el módulo 05.
-- Los permisos y las políticas llegan en la migración siguiente.

create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  nombre     text not null check (char_length(nombre) between 1 and 80),
  created_at timestamptz not null default now()
);

create table public.teams (
  id         uuid primary key default gen_random_uuid(),
  nombre     text not null check (char_length(nombre) between 1 and 80),
  created_at timestamptz not null default now()
);

create table public.memberships (
  team_id    uuid not null references public.teams (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  rol        text not null check (rol in ('admin', 'miembro')),
  created_at timestamptz not null default now(),
  primary key (team_id, user_id)
);
-- El índice de la clave primaria va ordenado por team_id: las políticas buscan por user_id.
create index memberships_user_idx on public.memberships (user_id);

create table public.sugerencias (
  id         uuid primary key default gen_random_uuid(),
  team_id    uuid not null references public.teams (id) on delete cascade,
  autor_id   uuid not null references auth.users (id),
  titulo     text not null check (char_length(titulo) between 3 and 120),
  etiquetas  text[] not null default '{}'
               check (cardinality(etiquetas) <= 5 and array_position(etiquetas, '') is null),
  estado     text not null default 'nueva' check (estado in ('nueva', 'planificada', 'descartada')),
  archivada  boolean not null default false,
  created_at timestamptz not null default now()
);
create index sugerencias_team_created_idx on public.sugerencias (team_id, created_at desc);

create table public.votos (
  sugerencia_id uuid not null references public.sugerencias (id) on delete cascade,
  user_id       uuid not null references auth.users (id) on delete cascade,
  created_at    timestamptz not null default now(),
  primary key (sugerencia_id, user_id)
);
create index votos_user_idx on public.votos (user_id);

-- Un voto por persona y sugerencia: el total se cuenta, no se guarda.
create view public.sugerencias_con_votos
  with (security_invoker = true) as
  select s.*, (select count(*) from public.votos v where v.sugerencia_id = s.id)::int as votos
  from public.sugerencias s;

-- Copia local del estado de la suscripción de cada equipo. Los mismos cuatro estados
-- que la unión `Suscripcion` de shared/plan.ts, con la fecha que pide cada uno.
create table public.subscriptions (
  team_id                uuid primary key references public.teams (id) on delete cascade,
  estado                 text not null default 'gratuito'
                           check (estado in ('gratuito', 'pro', 'cancelado', 'impagado')),
  renueva_el             timestamptz,
  termina_el             timestamptz,
  impago_desde           timestamptz,
  stripe_subscription_id text unique,
  updated_at             timestamptz not null default now(),
  constraint subscriptions_fecha_segun_estado check (
    estado = 'gratuito'
    or (estado = 'pro' and renueva_el is not null)
    or (estado = 'cancelado' and termina_el is not null)
    or (estado = 'impagado' and impago_desde is not null)
  )
);

alter table public.profiles       enable row level security;
alter table public.teams          enable row level security;
alter table public.memberships    enable row level security;
alter table public.sugerencias    enable row level security;
alter table public.votos          enable row level security;
alter table public.subscriptions  enable row level security;
