-- Deshace scripts/sembrar-carga.sql: borra los equipos de carga y, por cascada, todo lo suyo.
delete from public.teams
where id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
   or id::text like 'dddddddd-dddd-4ddd-8ddd-%';
