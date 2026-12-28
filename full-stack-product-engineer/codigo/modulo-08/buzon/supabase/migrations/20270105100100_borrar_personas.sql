-- Borrar a una persona: lo que escribió se queda con el equipo, sin su nombre.
-- Tres tablas apuntaban a `auth.users` sin decir qué hacer al borrar (`no action`): borrar a una
-- persona que había escrito una sugerencia, subido un adjunto o creado una clave fallaba. Ahora
-- el autor pasa a nulo; el resto de lo suyo (perfil, pertenencias y votos) ya caía en cascada.

alter table public.sugerencias
  drop constraint sugerencias_autor_id_fkey,
  add constraint sugerencias_autor_id_fkey foreign key (autor_id) references auth.users (id) on delete set null;

-- «Una sugerencia web tiene autor» deja de ser cierto cuando se borra a la persona. La restricción no
-- se quita: se rehace para admitir un autor nulo solo si lo puso a nulo el borrado de su cuenta.
-- `autor_borrado` lo escribe el disparador de abajo; ningún rol de la Data API puede cambiar `autor_id`.
alter table public.sugerencias add column autor_borrado boolean not null default false;
alter table public.sugerencias drop constraint sugerencias_autor_segun_origen;
alter table public.sugerencias
  add constraint sugerencias_autor_segun_origen check (autor_id is not null or origen <> 'web' or autor_borrado);

create function public.marcar_autor_borrado()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.autor_borrado := false; -- ninguna sugerencia nace con el autor borrado
  elsif old.autor_id is not null and new.autor_id is null then
    new.autor_borrado := true; -- solo lo hace el `on delete set null` de la clave foránea
  end if;
  return new;
end;
$$;

-- Un disparador no se llama a mano: solo lo ejecuta la base al insertar o cambiar la fila.
revoke execute on function public.marcar_autor_borrado() from public, anon, authenticated;

create trigger marcar_autor_borrado
  before insert or update of autor_id on public.sugerencias
  for each row execute function public.marcar_autor_borrado();

alter table public.adjuntos
  alter column subido_por drop not null,
  drop constraint adjuntos_subido_por_fkey,
  add constraint adjuntos_subido_por_fkey foreign key (subido_por) references auth.users (id) on delete set null;

alter table public.api_keys
  alter column creada_por drop not null,
  drop constraint api_keys_creada_por_fkey,
  add constraint api_keys_creada_por_fkey foreign key (creada_por) references auth.users (id) on delete set null;
