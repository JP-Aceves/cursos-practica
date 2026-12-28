-- pgTAP: las claves de API. Solo el admin las ve, y nadie con sesión lee el hash.
begin;
select plan(6);

-- Parte de una tabla vacía: la transacción se deshace al terminar.
delete from public.api_keys;
insert into public.api_keys (team_id, nombre, prefijo, hash, creada_por)
values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'prueba', 'AAAAAAAAAAAA', repeat('a', 64),
        '11111111-1111-4111-8111-111111111111');

create function pg_temp.entrar(quien uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', quien, 'role', 'authenticated')::text, true);
$$;

set local role authenticated;

select pg_temp.entrar('11111111-1111-4111-8111-111111111111');
select is((select count(*) from public.api_keys), 1::bigint, 'Ana, admin de Aurora, ve la clave de su equipo');
select throws_ok(
  $$select hash from public.api_keys$$,
  '42501',
  null,
  'ni el admin puede leer la columna hash'
);

select pg_temp.entrar('22222222-2222-4222-8222-222222222222');
select is((select count(*) from public.api_keys), 0::bigint, 'Carla, miembro, no ve ninguna');

select pg_temp.entrar('33333333-3333-4333-8333-333333333333');
select is((select count(*) from public.api_keys), 0::bigint, 'Bruno, de otro equipo, no ve ninguna');

reset role;
select is(
  (select count(*) from public.api_keys where has_table_privilege('anon', 'public.api_keys', 'select')),
  0::bigint,
  'anon no tiene SELECT sobre api_keys'
);

-- TRUNCATE no pasa por RLS: ninguna tabla de public lo concede a los roles de la API.
select is(
  (select count(*) from pg_tables t, (values ('anon'), ('authenticated'), ('service_role')) r(rol)
    where t.schemaname = 'public'
      and has_table_privilege(r.rol, format('public.%I', t.tablename), 'truncate')),
  0::bigint,
  'ningún rol de la API puede vaciar una tabla con TRUNCATE'
);

select * from finish();
rollback;
