-- Permisos (GRANT) y políticas (RLS) de todas las tablas del Buzón.
-- Tres capas: GRANT dice qué rol toca la tabla, RLS cierra las filas y la política abre las
-- que cumplen la condición. A `anon` no se le concede nada: sin sesión, el Buzón no existe.

-- Funciones que las políticas necesitan para mirar `memberships` sin que RLS se llame a sí
-- misma. Viven en un esquema que la Data API no expone y fijan `search_path`.
create schema privado;
grant usage on schema privado to authenticated;

create function privado.es_miembro(equipo uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.memberships m
    where m.team_id = equipo and m.user_id = (select auth.uid())
  );
$$;

create function privado.es_admin(equipo uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.memberships m
    where m.team_id = equipo and m.user_id = (select auth.uid()) and m.rol = 'admin'
  );
$$;

create function privado.comparten_equipo(otro uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.memberships mia
    join public.memberships suya on suya.team_id = mia.team_id
    where mia.user_id = (select auth.uid()) and suya.user_id = otro
  );
$$;

revoke execute on function privado.es_miembro(uuid), privado.es_admin(uuid), privado.comparten_equipo(uuid)
  from public, anon;
grant execute on function privado.es_miembro(uuid), privado.es_admin(uuid), privado.comparten_equipo(uuid)
  to authenticated;

-- profiles: cada persona ve su perfil y el de quien comparte equipo con ella.
grant select on public.profiles to authenticated;
grant insert (id, nombre) on public.profiles to authenticated;
grant update (nombre) on public.profiles to authenticated;

create policy "ver mi perfil y el de mi equipo" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or privado.comparten_equipo(id));

create policy "crear mi perfil" on public.profiles
  for insert to authenticated
  with check (id = (select auth.uid()));

create policy "editar mi perfil" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- teams: se ven los de los que eres miembro. Un equipo se crea con crear_equipo(), no con INSERT.
grant select on public.teams to authenticated;
grant update (nombre) on public.teams to authenticated;

create policy "ver mis equipos" on public.teams
  for select to authenticated
  using (privado.es_miembro(id));

create policy "el admin renombra el equipo" on public.teams
  for update to authenticated
  using (privado.es_admin(id))
  with check (privado.es_admin(id));

-- memberships: ves a tu equipo; solo el admin añade, cambia roles y echa; cualquiera se va.
grant select, delete on public.memberships to authenticated;
grant insert (team_id, user_id, rol) on public.memberships to authenticated;
grant update (rol) on public.memberships to authenticated;

create policy "ver las pertenencias de mi equipo" on public.memberships
  for select to authenticated
  using (privado.es_miembro(team_id));

create policy "el admin añade miembros" on public.memberships
  for insert to authenticated
  with check (privado.es_admin(team_id));

create policy "el admin cambia roles" on public.memberships
  for update to authenticated
  using (privado.es_admin(team_id))
  with check (privado.es_admin(team_id));

create policy "el admin echa y cada uno se va" on public.memberships
  for delete to authenticated
  using (privado.es_admin(team_id) or user_id = (select auth.uid()));

-- sugerencias: el equipo las ve, cualquier miembro crea las suyas; clasificar y borrar es del admin.
-- El GRANT por columnas cierra lo que la política no mira: quien crea no puede fijar el estado,
-- ni archivarla, ni inventarse la fecha; quien clasifica solo toca `estado` y `archivada`.
grant select, delete on public.sugerencias to authenticated;
grant insert (team_id, autor_id, titulo, etiquetas) on public.sugerencias to authenticated;
grant update (estado, archivada) on public.sugerencias to authenticated;
grant select on public.sugerencias_con_votos to authenticated;

create policy "ver las sugerencias de mi equipo" on public.sugerencias
  for select to authenticated
  using (privado.es_miembro(team_id));

create policy "un miembro crea la suya" on public.sugerencias
  for insert to authenticated
  with check (privado.es_miembro(team_id) and autor_id = (select auth.uid()));

create policy "el admin clasifica y archiva" on public.sugerencias
  for update to authenticated
  using (privado.es_admin(team_id))
  with check (privado.es_admin(team_id));

create policy "el admin borra" on public.sugerencias
  for delete to authenticated
  using (privado.es_admin(team_id));

-- votos: uno por persona y sugerencia; solo en sugerencias que ves, y solo a tu nombre.
grant select, delete on public.votos to authenticated;
grant insert (sugerencia_id, user_id) on public.votos to authenticated;

create policy "ver los votos de mi equipo" on public.votos
  for select to authenticated
  using (exists (select 1 from public.sugerencias s where s.id = sugerencia_id));

create policy "votar a mi nombre" on public.votos
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.sugerencias s where s.id = sugerencia_id)
  );

create policy "quitar mi voto" on public.votos
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- subscriptions: el equipo la lee y nadie con sesión la escribe. La escribe el servidor
-- (el webhook del módulo 06) con la clave secreta, que también necesita su GRANT.
grant select on public.subscriptions to authenticated;
grant select, insert, update on public.subscriptions to service_role;

create policy "ver la suscripción de mi equipo" on public.subscriptions
  for select to authenticated
  using (privado.es_miembro(team_id));

-- crear_equipo: la única forma de crear un equipo. Crea el equipo, hace admin a quien lo crea
-- y abre su suscripción gratuita, las tres cosas o ninguna.
create function public.crear_equipo(nombre_equipo text)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  yo    uuid := (select auth.uid());
  nuevo uuid;
begin
  if yo is null then
    raise exception 'Hace falta una sesión' using errcode = '28000';
  end if;
  insert into public.teams (nombre) values (nombre_equipo) returning id into nuevo;
  insert into public.memberships (team_id, user_id, rol) values (nuevo, yo, 'admin');
  insert into public.subscriptions (team_id) values (nuevo);
  return nuevo;
end;
$$;

revoke execute on function public.crear_equipo(text) from public, anon;
grant execute on function public.crear_equipo(text) to authenticated;
