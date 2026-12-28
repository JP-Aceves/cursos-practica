-- Stripe, segunda parte: una función que anota el evento y aplica el estado en una transacción.
-- Es el patrón de `registrar_sugerencia_externa` (webhooks_entrantes): `webhook_events` con
-- `proveedor = 'stripe'`. Si el cambio falla, la anotación del evento se deshace y el reintento
-- de Stripe vuelve a aplicarlo.

-- Cuándo se preguntó a Stripe por última vez. Una respuesta más antigua no pisa a una más nueva.
alter table public.subscriptions add column sincronizada_at timestamptz;

create function public.aplicar_suscripcion_de_stripe(
  p_customer_id     text,
  p_estado          text,
  p_visto_at        timestamptz,        -- el instante en que se hizo la pregunta a Stripe
  p_subscription_id text default null,
  p_renueva_el      timestamptz default null,
  p_termina_el      timestamptz default null,
  p_impago_desde    timestamptz default null,
  p_evento_id       text default null,  -- null cuando la llama la reconciliación: no hay evento que anotar
  p_tipo            text default 'reconciliacion'
)
returns table (resultado text, estado_anterior text)
language plpgsql
set search_path = ''
as $$
declare
  equipo   uuid;
  anterior text;
  ultima   timestamptz;
  nuevo    int;
begin
  -- Un cliente que no es de ningún equipo no se anota: si es una carrera, la reconciliación lo corrige.
  select team_id into equipo from public.stripe_customers where customer_id = p_customer_id;
  if equipo is null then
    return query select 'desconocido'::text, null::text;
    return;
  end if;

  if p_evento_id is not null then
    insert into public.webhook_events (proveedor, evento_id, tipo)
    values ('stripe', p_evento_id, p_tipo)
    on conflict do nothing;
    get diagnostics nuevo = row_count;
    if nuevo = 0 then
      return query select 'repetido'::text, null::text;
      return;
    end if;
  end if;

  -- El bloqueo de la fila pone en cola a dos sincronizaciones del mismo equipo.
  select s.estado, s.sincronizada_at into anterior, ultima
  from public.subscriptions s where s.team_id = equipo for update;

  if ultima is not null and ultima >= p_visto_at then
    return query select 'obsoleto'::text, anterior;
    return;
  end if;

  insert into public.subscriptions as s
    (team_id, estado, renueva_el, termina_el, impago_desde, stripe_subscription_id, sincronizada_at, updated_at)
  values
    (equipo, p_estado, p_renueva_el, p_termina_el, p_impago_desde, p_subscription_id, p_visto_at, now())
  on conflict (team_id) do update set
    estado = excluded.estado,
    renueva_el = excluded.renueva_el,
    termina_el = excluded.termina_el,
    -- El impago cuenta desde el primer fallo: si ya estaba impagado, la fecha no se mueve.
    impago_desde = case
      when excluded.estado = 'impagado' and s.estado = 'impagado' then s.impago_desde
      else excluded.impago_desde
    end,
    stripe_subscription_id = excluded.stripe_subscription_id,
    sincronizada_at = excluded.sincronizada_at,
    updated_at = now();

  return query select 'aplicado'::text, anterior;
end;
$$;

revoke execute on function public.aplicar_suscripcion_de_stripe(text, text, timestamptz, text, timestamptz, timestamptz, timestamptz, text, text)
  from public, anon, authenticated;
grant execute on function public.aplicar_suscripcion_de_stripe(text, text, timestamptz, text, timestamptz, timestamptz, timestamptz, text, text)
  to service_role;

-- La función corre como `service_role` y el bloqueo `for update` pide permiso de UPDATE (ya lo tiene)
-- y el de lectura de `stripe_customers` (concedido en la migración anterior).
