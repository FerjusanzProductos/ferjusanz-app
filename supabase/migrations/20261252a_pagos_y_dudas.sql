-- Control de pagos por albarán y preguntas para Carmen (Tito, 09/12/2026).
-- albaran_pagos: cómo y cuándo se pagó cada albarán de Golden (datáfono, efectivo, transferencia, recibo…), y quién lo dice.
-- dudas: preguntas que Carmen contesta en la app; al contestar, lo que se pueda se apunta solo (disparador).

create table if not exists public.albaran_pagos (
  serie text not null,
  numero text not null,
  cliente_codigo text,
  medio text not null check (medio in ('datafono','efectivo','transferencia','recibo','otra_factura','debe','anulado')),
  fecha date,
  importe numeric(12,2),
  aparato text,              -- datáfono (los 3 últimos números)
  fuente text not null,      -- 'banco' (cruce de importes exactos) · 'carmen' (lo contestó ella)
  nota text,
  creado timestamptz not null default now(),
  primary key (serie, numero)
);
alter table public.albaran_pagos enable row level security;
drop policy if exists leer on public.albaran_pagos;
create policy leer on public.albaran_pagos for select to authenticated using ((select rol_actual()) = any (array['oficina','admin']));

create table if not exists public.dudas (
  id uuid primary key default gen_random_uuid(),
  clave text unique not null,        -- p. ej. 'alb:F/2089' (para no preguntar dos veces lo mismo)
  tipo text not null,                -- 'albaran' · 'datafono'
  para uuid references auth.users(id) on delete set null,  -- a quién se le pregunta (null = a cualquiera de la oficina)
  titulo text not null,
  detalle text,
  opciones jsonb not null default '[]',  -- [{v,t}]
  pide_fecha boolean not null default false,
  datos jsonb not null default '{}',
  respuesta text,                    -- v de la opción, o 'no_se'
  fecha_resp date,
  nota text,
  respondido_por uuid,
  respondido_en timestamptz,
  aplicado_en timestamptz,
  aplicado text,                     -- qué se hizo con la respuesta
  creado timestamptz not null default now()
);
alter table public.dudas enable row level security;
drop policy if exists leer on public.dudas;
create policy leer on public.dudas for select to authenticated using ((select rol_actual()) = any (array['oficina','admin']));

-- Guardar una respuesta (se puede cambiar cuantas veces quiera; la nota se guarda sola mientras escribe)
create or replace function public.responder_duda(p_id uuid, p_respuesta text, p_nota text, p_fecha date)
returns public.dudas language plpgsql security definer set search_path = public as $$
declare d public.dudas;
begin
  if (select rol_actual()) is distinct from 'oficina' and (select rol_actual()) is distinct from 'admin' then raise exception 'Sin permiso'; end if;
  select * into d from public.dudas where id = p_id for update;
  if not found then raise exception 'Esa pregunta ya no existe'; end if;
  if p_respuesta is not null and p_respuesta <> 'no_se' and not exists (select 1 from jsonb_array_elements(d.opciones) o where o->>'v' = p_respuesta) then raise exception 'Respuesta no válida'; end if;
  update public.dudas set respuesta = p_respuesta, nota = nullif(btrim(coalesce(p_nota, '')), ''), fecha_resp = p_fecha,
    respondido_por = auth.uid(), respondido_en = case when p_respuesta is null then null else now() end,
    aplicado_en = null, aplicado = null
  where id = p_id returning * into d;
  return d;
end $$;
revoke all on function public.responder_duda(uuid, text, text, date) from public, anon;
grant execute on function public.responder_duda(uuid, text, text, date) to authenticated;

-- Al contestar una duda de albarán, se apunta solo cómo se pagó (o que lo debe / está anulado / va en otra factura).
-- Lo que viene del banco (cruce exacto) no se pisa: si Carmen dice otra cosa, queda anotado para revisarlo.
create or replace function public.aplicar_duda() returns trigger language plpgsql security definer set search_path = public as $$
declare s text := new.datos->>'serie'; n text := new.datos->>'numero'; ya public.albaran_pagos;
begin
  if new.tipo <> 'albaran' or s is null then return new; end if;
  select * into ya from public.albaran_pagos where serie = s and numero = n;
  if new.respuesta is null or new.respuesta = 'no_se' then
    if ya.fuente = 'carmen' then delete from public.albaran_pagos where serie = s and numero = n; end if;
    new.aplicado := case when new.respuesta = 'no_se' then 'Sin cambios: no lo sabe' else null end; new.aplicado_en := case when new.respuesta is null then null else now() end;
    return new;
  end if;
  if ya.fuente = 'banco' and ya.medio <> new.respuesta then
    new.aplicado := 'No cambiado: el banco dice ' || ya.medio || ' el ' || to_char(ya.fecha, 'DD/MM') || '. Lo revisa Claude.'; new.aplicado_en := now(); return new;
  end if;
  insert into public.albaran_pagos (serie, numero, cliente_codigo, medio, fecha, importe, fuente, nota)
  values (s, n, new.datos->>'cliente', new.respuesta, new.fecha_resp, (new.datos->>'total')::numeric, 'carmen', new.nota)
  on conflict (serie, numero) do update set medio = excluded.medio, fecha = excluded.fecha, nota = excluded.nota, fuente = 'carmen', creado = now()
    where albaran_pagos.fuente = 'carmen';
  new.aplicado := 'Apuntado en el albarán'; new.aplicado_en := now();
  return new;
end $$;
drop trigger if exists aplicar_duda on public.dudas;
create trigger aplicar_duda before update of respuesta, nota, fecha_resp on public.dudas for each row execute function public.aplicar_duda();
