-- Un usuario que solo puede leer. Es el que usan la IA y cualquier herramienta de consulta.
do $$ begin
  if not exists (select from pg_roles where rolname = 'lector') then create role lector login password 'lector'; end if;
end $$;
alter role lector set default_transaction_read_only = on;
grant usage on schema origen, bi to lector;
grant select on all tables in schema origen, bi to lector;
