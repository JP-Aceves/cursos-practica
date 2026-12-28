-- Quita los equipos «Demo NNN»: las sugerencias, las suscripciones y su historial caen en cascada.
delete from public.teams where nombre like 'Demo %';
