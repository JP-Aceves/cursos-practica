-- MRR de hoy, desde `subscriptions`. Cuenta los equipos `pro` y los `impagado` (en Stripe, `active` y
-- `past_due`). Un `cancelado` ya no renueva: sale del MRR al cancelar, aunque conserve el acceso hasta su
-- fecha (Stripe lo sigue contando hasta entonces: `cancelado_con_acceso` es la diferencia).
-- `:precio` es el precio mensual en céntimos enteros (el del Price de Stripe).
-- `:hoy` es la fecha de referencia (un día de calendario, no un instante).
select
  count(*) filter (where estado in ('pro', 'impagado'))                          as equipos_de_pago,
  count(*) filter (where estado in ('pro', 'impagado')) * :precio                as mrr_centimos,
  count(*) filter (where estado = 'impagado') * :precio                          as de_ellos_en_riesgo,
  count(*) filter (where estado = 'cancelado' and termina_el > :'hoy'::date) * :precio
                                                                                 as cancelado_con_acceso
from public.subscriptions;
