-- Coincidencias del datáfono que Carmen comprueba antes de darlas por cobradas (Tito, 17/12/2026: «Que sea tarea de Carmen»).
-- El cruce (scripts/banco/datafono-cruce.py --guardar) ya NO apunta nada como cobrado: deja aquí la coincidencia.
-- Carmen mira el ticket del datáfono: «Sí, es suyo» la pasa a golden_cobros_confirmados (lista «marcar en Golden»);
-- «No» la descarta y el cruce no la vuelve a proponer.
create table if not exists public.datafono_comprobar (
  id bigserial primary key,
  serie text not null, numero text not null, codigo text not null,
  fecha date not null,            -- día de venta del datáfono
  aparato text, liquidacion numeric, importe numeric not null, nota text,
  estado text check (estado in ('si', 'no')),  -- null = sin comprobar
  decidido_por uuid, decidido timestamptz, creado timestamptz not null default now(),
  unique (serie, numero, codigo)
);
alter table public.datafono_comprobar enable row level security;
drop policy if exists leer on public.datafono_comprobar;
create policy leer on public.datafono_comprobar for select to authenticated using (rol_actual() = any (array['oficina','admin']));
grant select on public.datafono_comprobar to authenticated;

create or replace function public.datafono_decidir(p_id bigint, p_si boolean) returns void
language plpgsql security definer set search_path = public as $$
declare d public.datafono_comprobar;
begin
  if rol_actual() is distinct from 'oficina' and rol_actual() is distinct from 'admin' then raise exception 'Sin permiso'; end if;
  update datafono_comprobar set estado = case when p_si then 'si' else 'no' end, decidido_por = auth.uid(), decidido = now()
    where id = p_id and estado is null returning * into d;
  if d.id is null then raise exception 'Ya estaba comprobado'; end if;
  if p_si then
    insert into golden_cobros_confirmados (serie, numero, codigo, fecha_cobro, nota, importe)
    select d.serie, d.numero, d.codigo, d.fecha, coalesce(d.nota, '') || ' · comprobado con el ticket por ' || coalesce((select nombre from perfiles where id = auth.uid()), 'la oficina'), d.importe
    where not exists (select 1 from golden_cobros_confirmados where serie = d.serie and numero = d.numero);
  end if;
end $$;
revoke all on function public.datafono_decidir(bigint, boolean) from public;
grant execute on function public.datafono_decidir(bigint, boolean) to authenticated;
