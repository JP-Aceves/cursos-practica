-- Las políticas de `sugerencias` llamaban a es_miembro(team_id) una vez por fila. Con 100.000
-- filas, un SELECT sin filtro tardaba entre 560 y 670 ms en local; con el equipo del usuario
-- calculado una vez por consulta, entre 15 y 25 ms. Mismas reglas, escritas para que el
-- planificador las calcule una sola vez.

create function privado.mis_equipos()
returns setof uuid
language sql stable security definer
set search_path = ''
as $$
  select m.team_id from public.memberships m where m.user_id = (select auth.uid());
$$;

create function privado.mis_equipos_admin()
returns setof uuid
language sql stable security definer
set search_path = ''
as $$
  select m.team_id from public.memberships m
  where m.user_id = (select auth.uid()) and m.rol = 'admin';
$$;

revoke execute on function privado.mis_equipos(), privado.mis_equipos_admin() from public, anon;
grant execute on function privado.mis_equipos(), privado.mis_equipos_admin() to authenticated;

alter policy "ver las sugerencias de mi equipo" on public.sugerencias
  using (team_id in (select privado.mis_equipos()));

alter policy "un miembro crea la suya" on public.sugerencias
  with check (team_id in (select privado.mis_equipos()) and autor_id = (select auth.uid()));

alter policy "el admin clasifica y archiva" on public.sugerencias
  using (team_id in (select privado.mis_equipos_admin()))
  with check (team_id in (select privado.mis_equipos_admin()));

alter policy "el admin borra" on public.sugerencias
  using (team_id in (select privado.mis_equipos_admin()));
