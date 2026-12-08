-- Aviso de pago (20261247f): «visto en el banco» solo si el pago viene del banco o del datáfono; si lo apuntó alguien
-- (p. ej. «Tito 08/12/2026: le pagaron a él con datáfono…»), dice «apuntado». Tito, 8/12/2026 (Taberna El Encanto).
create or replace function public.aviso_cobro_banco()
returns trigger language plpgsql security definer set search_path = public as $$
declare r record;
begin
  for r in select n.codigo, sum(coalesce(n.importe, 0)) imp, string_agg(n.serie || '/' || n.numero, ', ' order by n.numero) fras, max(n.fecha_cobro) f,
                  bool_and(coalesce(n.nota, '') ~* '^(banco|según el datáfono|datáfono)') banco
           from nuevos n where coalesce(n.nota, '') not like 'App:%' group by n.codigo loop
    perform public._aviso_cobro((case when r.banco then '🏦' else '💶' end) || ' Ha pagado ' || public._nombre_cli_golden(r.codigo),
      (case when r.banco then '🏦 ' else '💶 ' end) || public._nombre_cli_golden(r.codigo) || ' ha pagado' || case when r.imp > 0 then ' ' || translate(to_char(r.imp, 'FM999G990D00'), ',.', '.,') || ' €' else '' end
        || ' (' || case when r.banco then 'visto en el banco' else 'apuntado' end || coalesce(' el ' || to_char(r.f, 'DD/MM/YYYY'), '') || '; Fra. ' || r.fras || '). Carmen: márcalo en Golden.',
      auth.uid());
  end loop;
  return null;
end $$;
