-- El perfil de cada persona se crea en la base, en la misma transacción que su cuenta:
-- un disparador sobre auth.users. Si la inserción falla, el registro entero falla.
-- El nombre sale de `raw_user_meta_data`, que lo manda quien se registra: por eso se recorta
-- a 80 caracteres y, si viene vacío, se usa la parte del correo antes de la arroba.

create function privado.crear_perfil()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, nombre)
  values (
    new.id,
    coalesce(
      nullif(left(trim(new.raw_user_meta_data ->> 'nombre'), 80), ''),
      nullif(left(split_part(coalesce(new.email, ''), '@', 1), 80), ''),
      'Sin nombre'
    )
  );
  return new;
end;
$$;

-- Nadie con sesión ni sin ella llama a la función: solo la ejecuta el disparador.
revoke execute on function privado.crear_perfil() from public, anon, authenticated;

create trigger al_registrarse
  after insert on auth.users
  for each row execute function privado.crear_perfil();
