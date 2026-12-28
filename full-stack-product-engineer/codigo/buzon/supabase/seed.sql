-- Datos de práctica, solo para la base local: tres personas en dos equipos (Ana, admin de Aurora;
-- Carla, miembro de Aurora; Bruno, admin de Brisa).
-- Contraseña de las tres: prueba-local-123. El seed escribe en auth.users como lo haría
-- GoTrue; los campos de token van vacíos y no nulos porque Auth falla al leerlos nulos.

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new
) values
  ('00000000-0000-0000-0000-000000000000', '11111111-1111-4111-8111-111111111111', 'authenticated', 'authenticated',
   'ana@aurora.test', crypt('prueba-local-123', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"nombre":"Ana"}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '22222222-2222-4222-8222-222222222222', 'authenticated', 'authenticated',
   'carla@aurora.test', crypt('prueba-local-123', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"nombre":"Carla"}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '33333333-3333-4333-8333-333333333333', 'authenticated', 'authenticated',
   'bruno@brisa.test', crypt('prueba-local-123', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"nombre":"Bruno"}', now(), now(), '', '', '', '');

insert into auth.identities (id, provider_id, user_id, identity_data, provider, created_at, updated_at, last_sign_in_at)
select gen_random_uuid(), u.id::text, u.id,
       jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
       'email', now(), now(), now()
from auth.users u;

-- Los perfiles no se insertan aquí: los crea el disparador `al_registrarse` al insertar en
-- auth.users, con el nombre que va en `raw_user_meta_data`.

insert into public.teams (id, nombre) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Aurora'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Brisa');

insert into public.memberships (team_id, user_id, rol) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'admin'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '22222222-2222-4222-8222-222222222222', 'miembro'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '33333333-3333-4333-8333-333333333333', 'admin');

insert into public.sugerencias (id, team_id, autor_id, titulo, etiquetas, estado, created_at) values
  ('a0000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '22222222-2222-4222-8222-222222222222',
   'Modo oscuro en el panel', '{interfaz}', 'planificada', '2026-11-01 10:00+00'),
  ('a0000000-0000-4000-8000-000000000002', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '22222222-2222-4222-8222-222222222222',
   'Exportar sugerencias a CSV', '{integraciones,informes}', 'nueva', '2026-11-02 10:00+00'),
  ('b0000000-0000-4000-8000-000000000001', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '33333333-3333-4333-8333-333333333333',
   'La lista tarda en cargar', '{rendimiento}', 'nueva', '2026-11-03 10:00+00');

insert into public.votos (sugerencia_id, user_id) values
  ('a0000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111'),
  ('a0000000-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222'),
  ('a0000000-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111'),
  ('b0000000-0000-4000-8000-000000000001', '33333333-3333-4333-8333-333333333333');

insert into public.subscriptions (team_id, estado, renueva_el) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'pro', '2026-12-22 00:00+00');
insert into public.subscriptions (team_id) values ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
