-- Lo vendido en noviembre de 2025: cuánto se había devuelto a fin de mes y cuánto al final.
set search_path to origen;
select date_trunc('month', p.momento)::date as vendido_en,
       round(sum(dv.unidades * l.precio * (1 - l.descuento) / 1.21)
             filter (where dv.fecha < date_trunc('month', p.momento) + interval '1 month')) as a_fin_de_mes,
       round(sum(dv.unidades * l.precio * (1 - l.descuento) / 1.21)) as hasta_hoy
from devoluciones dv join lineas l using (pedido_id, linea) join pedidos p using (pedido_id)
where p.momento >= '2026-08-01' or date_trunc('month', p.momento) = '2025-11-01'
group by 1 order by 1;
