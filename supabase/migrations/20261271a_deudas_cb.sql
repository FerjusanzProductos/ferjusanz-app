-- Deudas de clientes con la C.B. (la empresa de antes). Tito, 29/12/2026: «dentro de Cobros quiero un apartado de deudas de clientes con la CB y estado».
-- Solo la ven y la cambian los administradores. Los datos NO van aquí ni en el repositorio: solo en la base.
create table if not exists public.deudas_cb (
  id uuid primary key default gen_random_uuid(),
  cliente text not null unique,
  empresa text,
  importe numeric not null check (importe > 0),
  situacion text not null check (situacion in ('abogado','juzgado','pagando','reclamar','dificil','confirmar','perdido')),
  estado text not null default '',
  proximo text,
  fecha_limite date,
  detalle text,
  pagos jsonb not null default '[]'::jsonb,
  actualizado timestamptz not null default now()
);
alter table public.deudas_cb enable row level security;
revoke all on public.deudas_cb from anon, authenticated;
grant select on public.deudas_cb to authenticated;
drop policy if exists leer on public.deudas_cb;
create policy leer on public.deudas_cb for select to authenticated using ((select public.rol_actual()) = 'admin');

-- Apuntar un pago a cuenta o cambiar el estado: solo por aquí, para que quede quién y cuándo y no se pise nada.
drop function if exists public.deuda_cb_apuntar(uuid, numeric, text, text, text);
create or replace function public.deuda_cb_apuntar(p_id uuid, p_importe numeric default null, p_nota text default null, p_estado text default null, p_proximo text default null, p_fecha date default null, p_situacion text default null)
returns void language plpgsql security definer set search_path to 'public' as $$
declare d public.deudas_cb; pag numeric;
begin
  if coalesce(public.rol_actual(), '') <> 'admin' then raise exception 'SIN_PERMISO'; end if;
  select * into d from public.deudas_cb where id = p_id for update;
  if not found then raise exception 'DATOS_NO_VALIDOS'; end if;
  if p_importe is not null then
    select coalesce(sum((x->>'importe')::numeric), 0) into pag from jsonb_array_elements(d.pagos) x;
    if p_importe = 0 or pag + p_importe < 0 or pag + p_importe > d.importe then raise exception 'El pago no puede ser mayor que lo que debe'; end if;
  end if;
  update public.deudas_cb set
    pagos = case when p_importe is null then pagos else pagos || jsonb_build_object('fecha', coalesce(p_fecha, (now() at time zone 'Europe/Madrid')::date), 'importe', round(p_importe, 2), 'nota', left(p_nota, 200), 'por', auth.uid()) end,
    situacion = coalesce(p_situacion, situacion),
    -- la fecha tope era de lo que había que hacer antes: si eso cambia, se quita
    fecha_limite = case when p_proximo is not null and p_proximo is distinct from coalesce(proximo, '') then null else fecha_limite end,
    estado = coalesce(left(p_estado, 600), estado), proximo = case when p_proximo is null then proximo else nullif(left(p_proximo, 300), '') end, actualizado = now()
  where id = p_id;
end $$;
revoke all on function public.deuda_cb_apuntar(uuid, numeric, text, text, text, date, text) from public, anon;
grant execute on function public.deuda_cb_apuntar(uuid, numeric, text, text, text, date, text) to authenticated;
