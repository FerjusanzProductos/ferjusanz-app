-- Aviso «X ha pagado… Carmen: márcalo en Golden» solo si Golden aún NO la tiene cobrada (Tito, 10/12/2026, con el de Vicens P/20.693:
-- «Esto Carmen no lo pone en Golden pero ya lo sabe»). Igual que 20261250a más el filtro de golden_tesoreria (estado 'CO').
create or replace function public.aviso_cobro_banco()
returns trigger language plpgsql security definer set search_path to 'public' as $$
declare r record;
begin
  for r in select n.codigo, sum(coalesce(n.importe, 0)) imp, string_agg(n.serie || '/' || n.numero, ', ' order by n.numero) fras, max(n.fecha_cobro) f,
                  bool_and(coalesce(n.nota, '') ~* '^(banco|según el datáfono|datáfono)') banco
           from nuevos n where coalesce(n.nota, '') not like 'App:%'
             and not exists (select 1 from golden_tesoreria t where t.tipo = 'C' and t.estado = 'CO' and t.serie = n.serie and t.numero = n.numero and upper(t.codigo) = upper(n.codigo))
           group by n.codigo loop
    perform public._aviso_cobro((case when r.banco then '🏦' else '💶' end) || ' Ha pagado ' || public._nombre_cli_golden(r.codigo),
      (case when r.banco then '🏦 ' else '💶 ' end) || public._nombre_cli_golden(r.codigo) || ' ha pagado' || case when r.imp > 0 then ' ' || translate(to_char(r.imp, 'FM999G990D00'), ',.', '.,') || ' €' else '' end
        || ' (' || case when r.banco then 'visto en el banco' else 'apuntado' end || coalesce(' el ' || to_char(r.f, 'DD/MM/YYYY'), '') || '; Fra. ' || r.fras || '). Carmen: márcalo en Golden.',
      auth.uid());
  end loop;
  return null;
end $$;
