-- Albaranes cobrados antes de facturarse (Tito, 16/12/2026, con el F/7255 de PIZZA NIL pagado con tarjeta: «que no salga como deuda»).
-- Se apuntan aquí. Cuando Golden mete el albarán en una factura, aplicar_albaranes_cobrados() resta ese dinero de la factura
-- (cobros_golden, como un cobro de la app) y, si queda pagada del todo, va a la lista naranja de Carmen y sale cobrada (20261247e).
-- Cada albarán se aplica una sola vez (cobro_id). No se aplica si Carmen ya lo puso «a cuenta» en Golden (se contaría dos veces).
-- Lo llaman las cargas de Golden (scripts/golden/compras-sql.py y albaranes-sql.py).
create table if not exists public.golden_albaranes_cobrados (
  serie text not null, numero text not null, codigo text not null,   -- albarán de Golden (como golden_albaranes)
  importe numeric not null check (importe > 0),
  forma text not null check (forma in ('efectivo', 'transferencia', 'bizum', 'tarjeta', 'cheque', 'otro')),
  fecha date not null, cobrado_por uuid references public.perfiles(id), nota text,
  cobro_id bigint references public.cobros_golden(id),               -- null hasta que se descuenta de su factura
  creado timestamptz not null default now(),
  primary key (serie, numero, codigo));
alter table public.golden_albaranes_cobrados enable row level security;
revoke all on public.golden_albaranes_cobrados from anon;
drop policy if exists leer on public.golden_albaranes_cobrados;
create policy leer on public.golden_albaranes_cobrados for select to authenticated using (rol_actual() = any (array['oficina','admin']));
grant select on public.golden_albaranes_cobrados to authenticated;

create or replace function public.aplicar_albaranes_cobrados()
returns int language plpgsql security definer set search_path = public as $$
declare r record; v_id bigint; v_a numeric; n int := 0;
begin
  for r in
    select c.*, t.serie fs, t.numero fn, t.codigo fc, t.total ftotal,
           greatest(0, round(t.total - coalesce((select sum((p->>'importe')::numeric) from jsonb_array_elements(
             case when jsonb_typeof(t.observacion_partes) = 'array' then t.observacion_partes else '[]'::jsonb end) p), 0)
             - public._cobrado_golden(t.serie, t.numero, t.codigo), 2)) pend,
           exists (select 1 from jsonb_array_elements(case when jsonb_typeof(t.observacion_partes) = 'array' then t.observacion_partes else '[]'::jsonb end) p
                   where p->'albaranes' ? c.numero or abs((p->>'importe')::numeric - c.importe) < 0.01)
             or coalesce(a.a_cuenta, 0) > 0 ya_a_cuenta
    from golden_albaranes_cobrados c
    join golden_albaranes a on a.serie = c.serie and a.numero = c.numero and upper(a.cliente_codigo) = upper(c.codigo) and a.facturado
    join golden_tesoreria t on t.tipo = 'C' and t.estado = 'PEN' and upper(t.codigo) = upper(c.codigo)
         and t.serie || '/' || t.numero = replace(a.factura, '.', '')
    where c.cobro_id is null
    order by c.fecha
  loop
    continue when r.ya_a_cuenta or r.pend <= 0;
    v_a := least(r.importe, r.pend);
    insert into cobros_golden (codigo, serie, numero, importe, forma, fecha, cobrado_por, apuntado_por, nota)
    values (r.fc, r.fs, r.fn, v_a, r.forma, r.fecha, r.cobrado_por, r.cobrado_por, 'Albarán ' || r.serie || '/' || r.numero || ' cobrado antes de facturar' || coalesce(' · ' || r.nota, ''))
    returning id into v_id;
    update golden_albaranes_cobrados set cobro_id = v_id where serie = r.serie and numero = r.numero and codigo = r.codigo;
    if r.pend - v_a <= 0.10 then
      insert into golden_cobros_confirmados (serie, numero, codigo, fecha_cobro, nota, importe)
      values (r.fs, r.fn, r.fc, r.fecha, 'App: albarán ' || r.serie || '/' || r.numero || ' cobrado en ' || r.forma || ' el ' || to_char(r.fecha, 'DD/MM'), r.ftotal)
      on conflict do nothing;
      update golden_tesoreria set estado = 'CO', fecha_cobro_pago = r.fecha, actualizado = now()
       where tipo = 'C' and estado = 'PEN' and serie = r.fs and numero = r.fn and upper(codigo) = upper(r.fc);
    end if;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.aplicar_albaranes_cobrados() from public, anon, authenticated;
