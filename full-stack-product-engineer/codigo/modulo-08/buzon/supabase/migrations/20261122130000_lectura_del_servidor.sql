-- La clave secreta (rol service_role) se salta RLS, pero no los permisos de tabla: sin este GRANT
-- el servidor no puede ni contar las sugerencias. Solo lectura, y solo desde código de servidor
-- que ya ha comprobado de qué equipo hablaba (lib/resumen-equipo.ts).
grant select on public.sugerencias to service_role;
