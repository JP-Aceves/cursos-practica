-- Cada encargado ve solo su tienda. La regla vive en la base, no en el cuadro.
set search_path to bi;
drop table if exists encargados;
create table encargados (usuario text primary key, tienda_id int references dim_tienda);
insert into encargados values
  ('granada', (select tienda_id from dim_tienda where nombre = 'Cumbre Granada'));

do $$ begin
  if not exists (select from pg_roles where rolname = 'granada') then create role granada; end if;
end $$;
grant usage on schema bi to granada;
grant select on hechos_ventas, dim_tienda, dim_fecha, encargados to granada;

alter table hechos_ventas enable row level security;
drop policy if exists su_tienda on hechos_ventas;
create policy su_tienda on hechos_ventas for select
  using (tienda_id in (select tienda_id from encargados where usuario = current_user));

-- La misma consulta, con dos personas.
select count(distinct tienda_id) as tiendas, sum(importe) as ventas
from hechos_ventas where fecha >= '2026-11-01';
set role granada;
select count(distinct tienda_id) as tiendas, sum(importe) as ventas
from hechos_ventas where fecha >= '2026-11-01';
reset role;

alter table hechos_ventas disable row level security;
