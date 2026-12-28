-- Adjuntos de las sugerencias: la fila dice qué fichero es y a qué sugerencia pertenece;
-- el fichero vive en el bucket privado `adjuntos`, en la ruta <team_id>/<id de la fila>.
-- Tabla, GRANT, RLS y políticas, en la misma migración.

-- Clave compuesta para que un adjunto no pueda apuntar a una sugerencia de otro equipo.
alter table public.sugerencias
  add constraint sugerencias_id_team_key unique (id, team_id);

create table public.adjuntos (
  id            uuid primary key default gen_random_uuid(),
  team_id       uuid not null references public.teams (id) on delete cascade,
  sugerencia_id uuid not null,
  nombre        text not null check (char_length(nombre) between 1 and 120),
  tipo          text not null check (tipo in ('image/png', 'image/jpeg', 'application/pdf')),
  bytes         integer not null check (bytes > 0),
  subido_por    uuid not null references auth.users (id),
  created_at    timestamptz not null default now(),
  foreign key (sugerencia_id, team_id)
    references public.sugerencias (id, team_id) on delete cascade
);
create index adjuntos_sugerencia_idx on public.adjuntos (sugerencia_id);
create index adjuntos_team_idx on public.adjuntos (team_id);

grant select, insert, delete on public.adjuntos to authenticated;

alter table public.adjuntos enable row level security;

create policy "ver los adjuntos de mi equipo" on public.adjuntos
  for select to authenticated
  using (privado.es_miembro(team_id));

create policy "un miembro adjunta a su nombre" on public.adjuntos
  for insert to authenticated
  with check (privado.es_miembro(team_id) and subido_por = (select auth.uid()));

create policy "el admin o quien lo subió lo borra" on public.adjuntos
  for delete to authenticated
  using (privado.es_admin(team_id) or subido_por = (select auth.uid()));

-- Storage: los permisos son políticas sobre storage.objects. La primera carpeta de la ruta
-- es el equipo; se compara como texto para que una ruta rara no rompa con un error de cast.
create policy "el equipo sube a su carpeta" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'adjuntos'
    and (storage.foldername(name))[1] in (
      select m.team_id::text from public.memberships m where m.user_id = (select auth.uid())
    )
  );

create policy "el equipo lee los ficheros de su carpeta" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'adjuntos'
    and (storage.foldername(name))[1] in (
      select m.team_id::text from public.memberships m where m.user_id = (select auth.uid())
    )
  );

-- Sobrescribir con `upsert` exige además UPDATE: solo el admin del equipo.
create policy "el admin sobrescribe en su carpeta" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'adjuntos'
    and (storage.foldername(name))[1] in (
      select m.team_id::text from public.memberships m
      where m.user_id = (select auth.uid()) and m.rol = 'admin'
    )
  )
  with check (
    bucket_id = 'adjuntos'
    and (storage.foldername(name))[1] in (
      select m.team_id::text from public.memberships m
      where m.user_id = (select auth.uid()) and m.rol = 'admin'
    )
  );

create policy "el admin o quien lo subió borra el fichero" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'adjuntos'
    and (
      owner_id = (select auth.uid())::text
      or (storage.foldername(name))[1] in (
        select m.team_id::text from public.memberships m
        where m.user_id = (select auth.uid()) and m.rol = 'admin'
      )
    )
  );
