-- Tito, 3/12/2026 («Sí», a cerrar del todo quién ve las ubicaciones): solo Tito, su padre y Julián
-- (los que ya tienen ve_ubicaciones) pueden cambiar quién ve o comparte la ubicación. Ningún otro admin, ni por la API.
-- Desde el SQL de mantenimiento (sin usuario) sí se puede.
create or replace function public.proteger_ubicaciones() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if auth.uid() is null then return new; end if;
  if (tg_op = 'INSERT' and (new.ve_ubicaciones or new.comparte_ubicacion))
     or (tg_op = 'UPDATE' and (new.ve_ubicaciones is distinct from old.ve_ubicaciones or new.comparte_ubicacion is distinct from old.comparte_ubicacion)) then
    if not coalesce((select ve_ubicaciones from public.perfiles where id = auth.uid() and activo), false) then
      raise exception 'SOLO_TITO_PADRE_JULIAN';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists proteger_ubicaciones on public.perfiles;
create trigger proteger_ubicaciones before insert or update on public.perfiles for each row execute function public.proteger_ubicaciones();
