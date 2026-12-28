-- Las seis cifras de la primera fila: valor, objetivo y año pasado, para el mes que elijas.
set search_path to bi;
with mes as (select date '2026-11-01' as m),
ventas as (
  select f.mes, sum(importe) as brutas, count(distinct pedido_id) as pedidos,
         sum(importe) - sum(coste) as margen
  from hechos_ventas join dim_fecha f using (fecha) group by 1),
dev as (select f.mes, sum(importe) as devuelto
        from hechos_devoluciones join dim_fecha f using (fecha) group by 1),
gente as (select f.mes, sum(visitas) as visitas
          from hechos_visitas join dim_fecha f using (fecha) group by 1),
obj as (select mes, sum(objetivo) as objetivo from hechos_objetivos group by 1),
todo as (select * from ventas join dev using (mes) join gente using (mes) left join obj using (mes))
select h.mes, h.brutas, round(100 * h.brutas / h.objetivo) as pct_objetivo,
       round(100 * (h.brutas / a.brutas - 1), 1) as anual,
       h.brutas - h.devuelto as netas,
       round(100 * h.margen / h.brutas, 1) as margen, round(100 * a.margen / a.brutas, 1) as margen_antes,
       round(100.0 * h.pedidos / h.visitas, 2) as conv, round(100.0 * a.pedidos / a.visitas, 2) as conv_antes,
       round(h.brutas / h.pedidos, 2) as ticket, round(a.brutas / a.pedidos, 2) as ticket_antes,
       round(100 * h.devuelto / h.brutas, 1) as devuelto, round(100 * a.devuelto / a.brutas, 1) as devuelto_antes
from todo h left join todo a on a.mes = (h.mes - interval '1 year')::date
join mes on h.mes = mes.m;
