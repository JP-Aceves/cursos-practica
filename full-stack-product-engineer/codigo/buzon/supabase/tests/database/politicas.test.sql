-- pgTAP: las políticas del Buzón, probadas dentro de la base con los usuarios del seed.
-- Se lanza con `npx supabase test db`; cada fichero corre en su transacción y la deshace.
begin;
select plan(9);

-- Ana es admin de Aurora; Carla, miembro de Aurora; Bruno, admin de Brisa.
create function pg_temp.entrar(quien uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', quien, 'role', 'authenticated')::text, true);
$$;

set local role authenticated;

select pg_temp.entrar('33333333-3333-4333-8333-333333333333');
select is(
  (select count(*) from public.sugerencias),
  1::bigint,
  'Bruno solo ve la sugerencia de Brisa'
);
select is(
  (select count(*) from public.sugerencias where team_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  0::bigint,
  'Bruno no ve ninguna de Aurora'
);
select throws_ok(
  $$insert into public.sugerencias (team_id, autor_id, titulo)
    values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '33333333-3333-4333-8333-333333333333', 'Colada en Aurora')$$,
  '42501',
  null,
  'Bruno no inserta en Aurora'
);

select pg_temp.entrar('22222222-2222-4222-8222-222222222222');
select is(
  (select count(*) from public.sugerencias),
  2::bigint,
  'Carla ve las dos de Aurora'
);
with cambiadas as (
  update public.sugerencias set estado = 'descartada'
  where id = 'a0000000-0000-4000-8000-000000000002' returning 1
)
select is((select count(*) from cambiadas), 0::bigint, 'Carla, que es miembro, no cambia el estado');

select throws_ok(
  $$update public.subscriptions set estado = 'gratuito' where team_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'$$,
  '42501',
  null,
  'nadie con sesión escribe subscriptions'
);

select pg_temp.entrar('11111111-1111-4111-8111-111111111111');
with cambiadas as (
  update public.sugerencias set estado = 'planificada'
  where id = 'a0000000-0000-4000-8000-000000000002' returning 1
)
select is((select count(*) from cambiadas), 1::bigint, 'Ana, que es admin, sí lo cambia');

reset role;
-- Las tablas que solo toca el servidor con la clave secreta llevan RLS y ninguna política a
-- propósito: un usuario con sesión no entra. Están nombradas aquí para que una nueva no pase
-- desapercibida.
select is(
  (select count(*) from pg_tables t
    where t.schemaname = 'public'
      and t.tablename not in ('webhook_events', 'usos_ia', 'stripe_customers', 'suscripcion_cambios')
      and not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = t.tablename)),
  0::bigint,
  'toda tabla de public, salvo las del servidor, tiene al menos una política'
);
select is(
  (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity),
  0::bigint,
  'ninguna tabla de public se quedó sin RLS'
);

select * from finish();
rollback;
