-- El procedimiento de supresión corre en el servidor con la clave secreta: lee las pertenencias
-- para saber qué equipos se van con la persona y borra esos equipos (la cascada hace el resto).
grant select on public.memberships to service_role;
grant delete on public.teams to service_role;
