-- Datos de práctica para las consultas de analítica: 200 equipos «Demo NNN» creados entre el 1 sep 2026
-- y el 28 feb 2027, con sus sugerencias y su historial de suscripción. Es una simulación hecha con
-- una función de azar fija (sin `random()`): cada ejecución da las mismas filas. «Hoy» es el 1 mar 2027.
-- Solo para la base local. `borrar-demo.sql` los quita; el borrado en cascada se lleva todo lo suyo.
\set ON_ERROR_STOP on
begin;

-- Un número entre 0 y 1 que depende solo de (equipo, ranura): estable entre ejecuciones.
create function pg_temp.azar(n int, k int) returns float8
language sql immutable as
$$ select (hashtextextended(n::text || ':' || k::text, 7) & 2147483647)::float8 / 2147483648.0 $$;

-- El historial lo escribimos nosotros con sus fechas: el disparador pondría `now()`.
alter table public.subscriptions disable trigger anotar_cambio_de_suscripcion;

create temp table demo as
select
  n,
  ('d0000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid as id,
  'Demo ' || lpad(n::text, 3, '0') as nombre,
  timestamptz '2026-09-01 10:00+00' + floor(n * 0.9) * interval '1 day' as creado,
  pg_temp.azar(n, 1) < 0.70 as activado,
  pg_temp.azar(n, 3) < 0.22 as quiere_pro
from generate_series(1, 200) as n;

insert into public.teams (id, nombre, created_at) select id, nombre, creado from demo;

-- Primera sugerencia en la primera semana; después, mes a mes, cada vez menos equipos siguen.
create temp table demo_meses as
select d.n, d.id, m,
       date_trunc('month', d.creado) + m * interval '1 month' as mes
from demo d, generate_series(0, 5) as m
where d.activado
  and date_trunc('month', d.creado) + m * interval '1 month' < timestamptz '2027-03-01 00:00+00'
  and (m = 0 or pg_temp.azar(d.n, 10 + m) < 0.60 * power(0.82, m));

insert into public.sugerencias (team_id, autor_id, titulo, created_at)
select dm.id, '11111111-1111-4111-8111-111111111111',
       'Sugerencia ' || dm.n || '-' || dm.m || '-' || s,
       case when dm.m = 0 and s = 1
            then d.creado + pg_temp.azar(dm.n, 2) * interval '7 days'
            else greatest(dm.mes + pg_temp.azar(dm.n, 20 + s) * interval '27 days', d.creado + interval '8 days') end
from demo_meses dm
join demo d using (n),
     generate_series(1, 3) as s
where s <= 1 + floor(pg_temp.azar(dm.n, 30 + dm.m) * 3);

-- Suscripciones: algunos equipos activados contratan Pro; un tercio cancela; unos pocos no pagan.
create temp table demo_pro as
select d.n, d.id, d.creado,
       d.creado + interval '3 days' + pg_temp.azar(d.n, 4) * interval '40 days' as inicio,
       pg_temp.azar(d.n, 5) < 0.35 as cancela,
       pg_temp.azar(d.n, 6) < 0.10 as impaga
from demo d
where d.activado and d.quiere_pro;
delete from demo_pro where inicio >= timestamptz '2027-03-01 00:00+00';

alter table demo_pro add column fin timestamptz;
update demo_pro set fin = inicio + interval '30 days' + pg_temp.azar(n, 7) * interval '60 days' where cancela;
update demo_pro set cancela = false where fin >= timestamptz '2027-03-01 00:00+00';

-- Fila actual de cada equipo.
insert into public.subscriptions (team_id, estado, renueva_el, termina_el, impago_desde, stripe_subscription_id)
select d.id,
       case when p.id is null then 'gratuito'
            when p.cancela then 'cancelado'
            when p.impaga then 'impagado'
            else 'pro' end,
       case when p.id is not null and not p.cancela and not p.impaga then timestamptz '2027-03-20 00:00+00' end,
       case when p.cancela then p.fin + interval '10 days' end,
       case when p.impaga then timestamptz '2027-02-27 00:00+00' end,
       case when p.id is not null then 'sub_demo_' || d.n end
from demo d
left join demo_pro p using (n);

-- Historial: alta gratuita, paso a Pro y, si la hay, la cancelación o el impago.
insert into public.suscripcion_cambios (team_id, estado_anterior, estado, cambiado_at)
select id, null, 'gratuito', creado from demo
union all select id, 'gratuito', 'pro', inicio from demo_pro
union all select id, 'pro', 'cancelado', fin from demo_pro where cancela
union all select id, 'pro', 'impagado', timestamptz '2027-02-27 00:00+00' from demo_pro where impaga and not cancela;

-- Nada de lo que pasa después de «hoy» existe todavía.
delete from public.sugerencias where created_at >= timestamptz '2027-03-01 00:00+00';

alter table public.subscriptions enable trigger anotar_cambio_de_suscripcion;
commit;
