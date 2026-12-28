-- pgTAP: los permisos de lo que escribe el webhook de Stripe.
begin;
select plan(9);

select has_table('public', 'stripe_customers', 'existe stripe_customers');

select is(
  (select count(*) from (values ('anon'), ('authenticated')) r(rol),
        (values ('stripe_customers'), ('subscriptions'), ('webhook_events')) t(tabla),
        (values ('truncate'), ('references'), ('trigger'), ('maintain')) p(permiso)
   where has_table_privilege(r.rol, 'public.' || t.tabla, p.permiso)),
  0::bigint,
  'anon y authenticated no tienen TRUNCATE, REFERENCES, TRIGGER ni MAINTAIN en las tres tablas'
);

select is(has_table_privilege('anon', 'public.stripe_customers', 'select'), false, 'anon no lee stripe_customers');
select is(has_table_privilege('authenticated', 'public.stripe_customers', 'select'), false, 'authenticated no lee stripe_customers');
select is(has_table_privilege('service_role', 'public.stripe_customers', 'insert'), true, 'el servidor liga clientes');
select is(has_table_privilege('service_role', 'public.stripe_customers', 'delete'), false, 'ni el servidor borra la ligadura');
select is(has_table_privilege('service_role', 'public.subscriptions', 'delete'), false, 'ni borra suscripciones');

select is(
  has_function_privilege('authenticated', 'public.aplicar_suscripcion_de_stripe(text, text, timestamptz, text, timestamptz, timestamptz, timestamptz, text, text)', 'execute'),
  false,
  'authenticated no ejecuta aplicar_suscripcion_de_stripe'
);
select is(
  has_function_privilege('service_role', 'public.aplicar_suscripcion_de_stripe(text, text, timestamptz, text, timestamptz, timestamptz, timestamptz, text, text)', 'execute'),
  true,
  'service_role sí'
);

select * from finish();
rollback;
