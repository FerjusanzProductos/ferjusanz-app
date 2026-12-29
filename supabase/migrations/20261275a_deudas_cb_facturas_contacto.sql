-- Deudas con la C.B.: facturas con fecha, datos para reclamar y enlace privado para el cliente.
-- Tito, 29/12/2026: «Que salgan las facturas y fechas… teléfonos y correos para reclamar. Direcciones también… que se pueda mandar enlace por WhatsApp business y correo».
-- Los datos de los clientes NO van aquí ni en el repositorio: solo en la base.
alter table public.deudas_cb add column if not exists facturas jsonb not null default '[]'::jsonb;   -- [{n: número, f: fecha, t: total, ac: pagado a cuenta, nota}]
alter table public.deudas_cb add column if not exists contacto jsonb not null default '{}'::jsonb;   -- {nif, responsable, telefonos, correos, direcciones, notas}: textos, uno por línea
alter table public.deudas_cb add column if not exists enlace text unique;

-- Cambiar los datos para reclamar (solo administradores).
create or replace function public.deuda_cb_contacto(p_id uuid, p_contacto jsonb)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if coalesce(public.rol_actual(), '') <> 'admin' then raise exception 'SIN_PERMISO'; end if;
  update public.deudas_cb set contacto = (select coalesce(jsonb_object_agg(k, left(btrim(p_contacto->>k), 2000)), '{}'::jsonb)
      from unnest(array['nif','responsable','telefonos','correos','direcciones','notas']) k where btrim(coalesce(p_contacto->>k, '')) <> ''), actualizado = now()
  where id = p_id;
  if not found then raise exception 'DATOS_NO_VALIDOS'; end if;
end $$;
revoke all on function public.deuda_cb_contacto(uuid, jsonb) from public, anon;
grant execute on function public.deuda_cb_contacto(uuid, jsonb) to authenticated;

-- Enlace privado del cliente. p_nuevo = true hace otro y el anterior deja de valer. Nunca para lo perdido o sin confirmar.
create or replace function public.deuda_cb_enlace(p_id uuid, p_nuevo boolean default false)
returns text language plpgsql security definer set search_path to 'public' as $$
declare t text;
begin
  if coalesce(public.rol_actual(), '') <> 'admin' then raise exception 'SIN_PERMISO'; end if;
  update public.deudas_cb set enlace = case when enlace is null or p_nuevo then replace(gen_random_uuid()::text, '-', '') else enlace end
    where id = p_id and situacion not in ('perdido', 'confirmar') returning enlace into t;
  if t is null then raise exception 'DATOS_NO_VALIDOS'; end if;
  return t;
end $$;
revoke all on function public.deuda_cb_enlace(uuid, boolean) from public, anon;
grant execute on function public.deuda_cb_enlace(uuid, boolean) to authenticated;

-- Lo que ve quien abre el enlace: solo sus facturas y sus pagos. Nada de cómo va, contactos ni notas nuestras.
create or replace function public.deuda_cb_publica(p_token text)
returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce((select jsonb_build_object('ok', true, 'cliente', d.cliente, 'empresa', d.empresa, 'importe', d.importe,
      'facturas', (select coalesce(jsonb_agg(jsonb_build_object('n', x->>'n', 'f', x->>'f', 't', x->'t', 'ac', x->'ac')), '[]'::jsonb) from jsonb_array_elements(d.facturas) x),
      'pagos', (select coalesce(jsonb_agg(jsonb_build_object('fecha', x->>'fecha', 'importe', x->'importe')), '[]'::jsonb) from jsonb_array_elements(d.pagos) x),
      'iban', (select e.iban from public.empresa e limit 1))
    from public.deudas_cb d where p_token ~ '^[a-f0-9]{32}$' and d.enlace = p_token and d.situacion not in ('perdido', 'confirmar')), jsonb_build_object('ok', false));
$$;
revoke all on function public.deuda_cb_publica(text) from public;
grant execute on function public.deuda_cb_publica(text) to anon, authenticated;
