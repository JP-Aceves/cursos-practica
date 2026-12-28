-- pgTAP: borrar a una persona que escribió sugerencias deja las sugerencias, sin autor, y la
-- restricción «una sugerencia web tiene autor» sigue valiendo para todo lo demás.
begin;
select plan(8);

select is(
  (select count(*)::int from pg_constraint
    where confrelid = 'auth.users'::regclass and contype = 'f' and confdeltype = 'a'
      and conrelid::regclass::text in ('sugerencias', 'adjuntos', 'api_keys')),
  0,
  'ninguna tabla del Buzón bloquea el borrado de una persona'
);

-- Una sugerencia web sin autor sigue sin poder entrar, aunque se intente marcarla como borrada.
select throws_ok(
  $$insert into public.sugerencias (team_id, titulo, origen, autor_borrado)
    values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Sin autor', 'web', true)$$,
  '23514',
  null,
  'una sugerencia web no nace sin autor'
);
select lives_ok(
  $$insert into public.sugerencias (team_id, titulo, origen)
    values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Desde la API', 'api')$$,
  'una sugerencia de la API sí entra sin autor'
);

-- Carla (miembro de Aurora) escribió dos sugerencias en el seed.
select is((select count(*)::int from public.sugerencias where autor_id = '22222222-2222-4222-8222-222222222222'), 2, 'Carla tiene dos sugerencias');
delete from auth.users where id = '22222222-2222-4222-8222-222222222222';
select is((select count(*)::int from public.sugerencias where id in ('a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002') and autor_id is null), 2, 'las sugerencias siguen, sin autor');
select is((select count(*)::int from public.sugerencias where id in ('a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002') and autor_borrado), 2, 'y quedan marcadas como de una persona borrada');
select is((select count(*)::int from public.sugerencias where autor_borrado and autor_id is not null), 0, 'ninguna sugerencia con autor queda marcada');
select is((select count(*)::int from public.memberships where user_id = '22222222-2222-4222-8222-222222222222'), 0, 'su pertenencia al equipo se borra');

select * from finish();
rollback;
