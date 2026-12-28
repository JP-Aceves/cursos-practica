-- Stripe, primera parte: qué equipo es cada cliente de Stripe.
-- Una fila por equipo: el que paga es el equipo, no la persona que pulsó el botón.
-- Solo el servidor la escribe y la lee (clave secreta): el navegador no necesita un `cus_…`.

create table public.stripe_customers (
  team_id     uuid primary key references public.teams (id) on delete cascade,
  customer_id text not null unique check (customer_id ~ '^cus_'),
  created_at  timestamptz not null default now()
);

alter table public.stripe_customers enable row level security;

-- Sin permisos para `anon` ni `authenticated`: ni siquiera de lectura. Los TRUNCATE, REFERENCES,
-- TRIGGER y MAINTAIN que la pila concede a cada tabla nueva ya los quitó `20261201100000_claves_de_api.sql`
-- con `alter default privileges` (módulo 05, clase 01): esta tabla solo recibe lo que se escribe aquí.
grant select, insert on public.stripe_customers to service_role;
