-- Al contestar Carmen una duda, se apunta solo (Tito, 09/12/2026: «que lo pongas tú automáticamente corregido en función de lo que diga»).
-- albarán: cómo se pagó (o que lo debe / anulado / otra factura). datáfono: si los albaranes de ese cliente de ese día (±1) suman justo el cobro,
-- quedan como pagados con datáfono. Lo que no cuadre exacto queda «Lo revisa Claude». Lo que dice el banco (cruce exacto) no se pisa.
alter table public.albaran_pagos add column if not exists duda_id uuid references public.dudas(id) on delete set null;

create or replace function public.aplicar_duda() returns trigger language plpgsql security definer set search_path = public as $$
declare s text := new.datos->>'serie'; n text := new.datos->>'numero'; ya public.albaran_pagos; dia date; imp numeric; tot numeric; k int; ins int;
begin
  delete from public.albaran_pagos where duda_id = new.id and fuente = 'carmen';   -- si cambia la respuesta, se quita lo apuntado antes
  new.aplicado_en := case when new.respuesta is null then null else now() end;
  if new.respuesta is null then new.aplicado := null; return new; end if;
  if new.respuesta = 'no_se' then new.aplicado := 'Sin cambios: no lo sabe'; return new; end if;
  if new.tipo = 'albaran' then
    select * into ya from public.albaran_pagos where serie = s and numero = n;
    if found then   -- ya lo dice el banco u otra pregunta (p. ej. un cobro del datáfono): no se pisa
      new.aplicado := case when ya.medio = new.respuesta then 'Ya estaba apuntado igual' || case when ya.fuente = 'banco' then ' (banco)' else '' end
        else 'No cambiado: ya consta ' || ya.medio || coalesce(' el ' || to_char(ya.fecha, 'DD/MM'), '') || case when ya.fuente = 'banco' then ' según el banco' else ' por otra respuesta' end || '. Lo revisa Claude.' end; return new;
    end if;
    insert into public.albaran_pagos (serie, numero, cliente_codigo, medio, fecha, importe, fuente, nota, duda_id)
    values (s, n, new.datos->>'cliente', new.respuesta, new.fecha_resp, (new.datos->>'total')::numeric, 'carmen', new.nota, new.id)
    on conflict (serie, numero) do nothing;
    new.aplicado := 'Apuntado en el albarán'; return new;
  end if;
  if new.tipo = 'datafono' then
    if new.respuesta = 'otro' then new.aplicado := 'Lo revisa Claude con la nota'; return new; end if;
    dia := (new.datos->>'dia')::date; imp := (new.datos->>'importe')::numeric;
    -- qué albaranes son: uno solo que dé justo el importe (±1 día); si no, todos los de ese día; si no, los de ±1 día. Si nada cuadra, Claude.
    create temp table if not exists _alb (serie text, numero text, cliente_codigo text, total numeric) on commit drop; truncate _alb;
    insert into _alb select serie, numero, cliente_codigo, total from public.golden_albaranes
      where upper(cliente_codigo) = upper(new.respuesta) and fecha between dia - 1 and dia + 1 and total > 0 and abs(total - imp) <= 0.03;
    get diagnostics k = row_count;
    if k <> 1 then truncate _alb; insert into _alb select serie, numero, cliente_codigo, total from public.golden_albaranes where upper(cliente_codigo) = upper(new.respuesta) and fecha = dia and total > 0;
      select coalesce(sum(total), 0), count(*) into tot, k from _alb; end if;
    if k = 0 or abs((select sum(total) from _alb) - imp) > 0.03 then truncate _alb; insert into _alb select serie, numero, cliente_codigo, total from public.golden_albaranes where upper(cliente_codigo) = upper(new.respuesta) and fecha between dia - 1 and dia + 1 and total > 0; end if;
    select coalesce(sum(total), 0), count(*) into tot, k from _alb;
    if k > 0 and abs(tot - imp) <= 0.03 then
      insert into public.albaran_pagos (serie, numero, cliente_codigo, medio, fecha, importe, aparato, fuente, nota, duda_id)
      select serie, numero, cliente_codigo, 'datafono', dia, total, right(new.datos->>'aparato', 3), 'carmen', new.nota, new.id from _alb
      on conflict (serie, numero) do nothing;
      get diagnostics ins = row_count;
      new.aplicado := case when ins = 0 then 'Ya estaba apuntado (' || k || case when k = 1 then ' albarán)' else ' albaranes)' end
        else 'Apuntado: ' || ins || case when ins = 1 then ' albarán pagado' else ' albaranes pagados' end || ' con datáfono el ' || to_char(dia, 'DD/MM') || case when ins < k then ' (' || (k - ins) || ' ya estaban)' else '' end end;
    else
      new.aplicado := case when k = 0 then 'Aún no están sus albaranes de esos días en Golden: Claude lo apunta cuando lleguen' else 'Lo revisa Claude: sus albaranes de esos días no dan justo ese importe' end;
    end if;
    return new;
  end if;
  return new;
end $$;
