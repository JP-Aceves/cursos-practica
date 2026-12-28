-- pgTAP: el historial de suscripciones y sus permisos.
begin;
select plan(9);

select has_table('public', 'suscripcion_cambios', 'existe suscripcion_cambios');

select is(
  (select count(*) from (values ('anon'), ('authenticated'), ('service_role')) r(rol),
        (values ('truncate'), ('references'), ('trigger'), ('maintain'), ('update'), ('delete')) p(permiso)
   where has_table_privilege(r.rol, 'public.suscripcion_cambios', p.permiso)),
  0::bigint,
  'ningún rol de la API vacía, edita ni borra el historial'
);
select is(has_table_privilege('authenticated', 'public.suscripcion_cambios', 'select'), false, 'authenticated no lo lee');
select is(has_table_privilege('service_role', 'public.suscripcion_cambios', 'insert'), true, 'el servidor lo escribe');

-- Un equipo nuevo: la fila de `subscriptions` nace con su primer cambio (de nada a gratuito).
insert into public.teams (id, nombre) values ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'Prueba');
insert into public.subscriptions (team_id) values ('cccccccc-cccc-4ccc-8ccc-cccccccccccc');
select results_eq(
  $$ select estado_anterior, estado from public.suscripcion_cambios where team_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc' $$,
  $$ values (null::text, 'gratuito'::text) $$,
  'el alta deja el cambio inicial'
);

update public.subscriptions
   set estado = 'pro', renueva_el = now() + interval '30 days'
 where team_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
select is(
  (select count(*)::int from public.suscripcion_cambios where team_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'),
  2,
  'pasar a pro deja un segundo cambio'
);

-- Cambiar solo la fecha de renovación no es un cambio de estado.
update public.subscriptions
   set renueva_el = now() + interval '60 days'
 where team_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
select is(
  (select count(*)::int from public.suscripcion_cambios where team_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'),
  2,
  'renovar no añade otra fila'
);

-- La columna `updated_at` o la fecha no disparan nada; el estado sí, aunque se repita el valor, no.
update public.subscriptions set estado = 'pro' where team_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
select is(
  (select count(*)::int from public.suscripcion_cambios where team_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'),
  2,
  'escribir el mismo estado no añade otra fila'
);

select is(
  has_function_privilege('authenticated', 'public.anotar_cambio_de_suscripcion()', 'execute'),
  false,
  'authenticated no ejecuta el disparador'
);

select * from finish();
rollback;
