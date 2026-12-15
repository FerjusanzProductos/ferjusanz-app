-- Corregir un albarán por WhatsApp (serie W, aún no está en Golden): número, fecha y líneas (Tito, 15/12/2026: «que Carmen pueda rectificar el número de albarán y demás»).
-- Solo oficina y admin. Una línea con cantidad 0 se quita. Recalcula base y total, y lleva el número nuevo a su «cómo se pagó» sin tocar lo cobrado (revisor: un cobro ya hecho no se cambia; si el total cambia, se avisa).
-- shortcut: sin recargo de equivalencia (hoy ningún albarán W lo lleva); añadirlo si un cliente W con recargo lo necesita.
create or replace function public.corregir_albaran_w(p_numero text, p_nuevo_numero text, p_fecha date, p_lineas jsonb)
returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare v_nuevo text := nullif(trim(p_nuevo_numero), ''); v_base numeric; v_total numeric; v_min bigint; v_cobrado numeric;
begin
  if coalesce(rol_actual(), '') not in ('oficina', 'admin') then raise exception 'Solo la oficina puede corregir albaranes'; end if;
  if not exists (select 1 from golden_albaranes where serie = 'W' and numero = p_numero) then raise exception 'No existe el albarán W/%', p_numero; end if;
  if v_nuevo is null or v_nuevo !~ '^[0-9]{1,12}$' then raise exception 'Número de albarán no válido'; end if;
  if v_nuevo <> p_numero and exists (select 1 from golden_albaranes where serie = 'W' and numero = v_nuevo) then raise exception 'Ya hay otro albarán W/%', v_nuevo; end if;
  if p_fecha is null then raise exception 'Falta la fecha'; end if;
  create temp table _l on commit drop as
    select (row_number() over ())::int * 10 orden, nullif(trim(x->>'producto_codigo'), '') producto_codigo, trim(x->>'descripcion') descripcion,
      (x->>'cantidad')::numeric cantidad, (x->>'precio')::numeric precio, coalesce((x->>'iva')::numeric, 4) iva
    from jsonb_array_elements(p_lineas) x where coalesce((x->>'cantidad')::numeric, 0) <> 0;
  if not exists (select 1 from _l) then raise exception 'El albarán tiene que llevar al menos una línea'; end if;
  if exists (select 1 from _l where coalesce(descripcion, '') = '' or precio is null or precio < 0 or cantidad < 0 or iva not in (0, 4, 10, 21)) then raise exception 'Revisa las líneas: falta el artículo o el precio, o hay un número mal'; end if;
  select coalesce(sum(round(cantidad * precio, 2)), 0) into v_base from _l;
  select v_base + coalesce(sum(c), 0) into v_total from (select round(sum(round(cantidad * precio, 2)) * iva / 100, 2) c from _l group by iva) t;
  delete from golden_albaran_lineas where serie = 'W' and numero = p_numero;
  select least(coalesce(min(contador), 0), 0) into v_min from golden_albaran_lineas;
  insert into golden_albaran_lineas (contador, serie, numero, orden, producto_codigo, descripcion, cantidad, precio, iva, importe, neto)
    select v_min - orden / 10, 'W', v_nuevo, orden, producto_codigo, descripcion, cantidad, precio, iva, round(round(cantidad * precio, 2) * (1 + iva / 100), 2), round(cantidad * precio, 2) from _l;
  update golden_albaranes set numero = v_nuevo, fecha = p_fecha, base = v_base, total = v_total, actualizado = now() where serie = 'W' and numero = p_numero;
  update albaran_pagos set numero = v_nuevo where serie = 'W' and numero = p_numero returning importe into v_cobrado;
  return 'W/' || v_nuevo || case when v_cobrado is not null and v_cobrado <> v_total then ' · ojo: se cobraron ' || replace(v_cobrado::text, '.', ',') || ' € y ahora el total es ' || replace(v_total::text, '.', ',') || ' €; el cobro no se ha cambiado, díselo a Tito' else '' end;
end $$;
revoke all on function public.corregir_albaran_w(text, text, date, jsonb) from public, anon;
grant execute on function public.corregir_albaran_w(text, text, date, jsonb) to authenticated;
