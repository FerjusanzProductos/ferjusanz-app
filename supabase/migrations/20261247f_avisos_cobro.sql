-- Aviso de cada cliente que paga (Tito, 6/12/2026: «que todos los clientes que se han pagado, que les salga el aviso a Carmen
-- también en notificaciones, en su chat, y que lo puedan ver todos»).
--  · Cobro apuntado en la app (cobros_golden) o pago confirmado por el banco (golden_cobros_confirmados, sin la nota «App:»):
--    un mensaje en el 💬 Chat del equipo y una notificación al móvil de todos (aviso-oficina, todos = true, abre Deudas).
--  · Los pagos a cuenta (la factura no queda pagada entera) también van a la lista naranja de Carmen hasta que ella pulse
--    «✔ Ya está en Golden» (en_golden). Se siguen restando hasta la siguiente carga de Golden; desde entonces los resta Golden (su nota «a cuenta»).
-- __REF__ = proyecto (real hvydnjaswdexttogsyen, pruebas pbeuxbwbpmlanbhhnpgy): se cambia al lanzarlo.

alter table public.mensajes alter column autor drop not null;   -- sin autor = aviso automático (p. ej. el banco)
alter table public.cobros_golden add column if not exists en_golden boolean not null default false;
alter table public.cobros_golden add column if not exists en_golden_el timestamptz;

create or replace function public._cobrado_golden(p_serie text, p_numero text, p_codigo text)
returns numeric language sql stable security definer set search_path = public as $$
  select coalesce(sum(importe), 0) from cobros_golden where not anulado and serie = p_serie and numero = p_numero and upper(codigo) = upper(p_codigo)
    -- «Ya está en Golden»: se sigue restando hasta que la siguiente carga de Golden traiga la factura (con su «a cuenta»)
    and (not en_golden or not exists (select 1 from golden_tesoreria t where t.tipo = 'C' and t.serie = p_serie and t.numero = p_numero
                                        and upper(t.codigo) = upper(p_codigo) and t.actualizado > cobros_golden.en_golden_el))
    and coalesce(public.rol_actual() in ('oficina', 'admin'), auth.uid() is null);   -- otros roles: 0 (la página del cliente entra sin sesión)
$$;

create or replace function public._aviso_cobro(p_titulo text, p_texto text, p_autor uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into mensajes (autor, texto) values (p_autor, p_texto);
  perform net.http_post(
    url := 'https://__REF__.supabase.co/functions/v1/aviso-oficina',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-jarvis-cron', (select valor from public.jarvis_ajustes where clave = 'cron_secreto')),
    body := jsonb_build_object('titulo', left(p_titulo, 80), 'texto', left(p_texto, 1000), 'todos', true, 'ir', 'deudas'));
exception when others then null;   -- un fallo del aviso nunca impide apuntar el cobro
end $$;
revoke all on function public._aviso_cobro(text, text, uuid) from public, anon, authenticated;

-- Nombre del cliente para el aviso
create or replace function public._nombre_cli_golden(p_codigo text)
returns text language sql stable security definer set search_path = public as $$
  select coalesce((select nullif(trim(nombre_comercial), '') from clientes where upper(codigo) = upper(p_codigo) order by activo desc limit 1),
                  (select trim(nombre) from golden_tesoreria where tipo = 'C' and upper(codigo) = upper(p_codigo) limit 1), p_codigo);
$$;
revoke all on function public._nombre_cli_golden(text) from public, anon, authenticated;

-- Cobro apuntado en la app: el aviso sale al final de apuntar_cobro_golden (uno por cobro, aunque pague varias facturas)
create or replace function public.apuntar_cobro_golden(p_codigo text, p_facturas jsonb, p_importe numeric, p_forma text, p_fecha date, p_cobrado_por uuid, p_nota text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r record; v_rest numeric := round(p_importe, 2); v_pend numeric; v_a numeric; v_out jsonb := '[]'::jsonb; v_quien text;
begin
  if rol_actual() is null or rol_actual() <> all (array['oficina', 'admin']) then raise exception 'SIN_PERMISO'; end if;
  if v_rest is null or v_rest <= 0 then raise exception 'Pon cuánto ha pagado.'; end if;
  select nombre into v_quien from perfiles where id = coalesce(p_cobrado_por, auth.uid());
  for r in select t.serie, t.numero, t.codigo, t.total, t.fecha_factura,
                  greatest(0, round(t.total - coalesce((select sum((p->>'importe')::numeric) from jsonb_array_elements(
                    case when jsonb_typeof(t.observacion_partes) = 'array' then t.observacion_partes else '[]'::jsonb end) p), 0)
                    - _cobrado_golden(t.serie, t.numero, t.codigo), 2)) pend
           from jsonb_array_elements(p_facturas) e
           join golden_tesoreria t on t.tipo = 'C' and t.estado = 'PEN' and t.serie = e->>'serie' and t.numero = e->>'numero' and upper(t.codigo) = upper(p_codigo)
           order by t.fecha_factura, t.numero
  loop
    exit when v_rest <= 0;
    v_pend := r.pend; if v_pend <= 0 then continue; end if;
    v_a := least(v_rest, v_pend);
    insert into cobros_golden (codigo, serie, numero, importe, forma, fecha, cobrado_por, nota)
    values (r.codigo, r.serie, r.numero, v_a, p_forma, coalesce(p_fecha, (now() at time zone 'Europe/Madrid')::date), coalesce(p_cobrado_por, auth.uid()), nullif(trim(p_nota), ''));
    v_rest := round(v_rest - v_a, 2);
    if v_pend - v_a <= 0.10 then   -- pagada del todo: a la lista de Carmen y cobrada en la copia de la app
      insert into golden_cobros_confirmados (serie, numero, codigo, fecha_cobro, nota, importe)
      values (r.serie, r.numero, r.codigo, coalesce(p_fecha, (now() at time zone 'Europe/Madrid')::date),
              'App: cobrado' || coalesce(' por ' || v_quien, '') || ' en ' || p_forma || ' (' || to_char(v_a, 'FM999990.00') || ' €)' || coalesce(' · ' || nullif(trim(p_nota), ''), ''), r.total)
      on conflict do nothing;
      update golden_tesoreria set estado = 'CO', fecha_cobro_pago = coalesce(p_fecha, (now() at time zone 'Europe/Madrid')::date), actualizado = now()
       where tipo = 'C' and estado = 'PEN' and serie = r.serie and numero = r.numero and upper(codigo) = upper(r.codigo);
    end if;
    v_out := v_out || jsonb_build_object('serie', r.serie, 'numero', r.numero, 'importe', v_a, 'pagada', v_pend - v_a <= 0.10);
  end loop;
  if jsonb_array_length(v_out) = 0 then raise exception 'Esas facturas ya no están pendientes.'; end if;
  if v_rest > 0.10 then raise exception 'Sobran % € sobre lo que deben esas facturas: marca más facturas o pon menos importe.', to_char(v_rest, 'FM999990.00'); end if;
  perform public._aviso_cobro('💶 Ha pagado ' || public._nombre_cli_golden(p_codigo),
    '💶 ' || public._nombre_cli_golden(p_codigo) || ' ha pagado ' || translate(to_char(round(p_importe, 2), 'FM999G990D00'), ',.', '.,') || ' € en ' || p_forma
      || coalesce(' a ' || v_quien, '') || ' el ' || to_char(coalesce(p_fecha, (now() at time zone 'Europe/Madrid')::date), 'DD/MM/YYYY')
      || ' (Fra. ' || (select string_agg((x->>'serie') || '/' || (x->>'numero') || case when (x->>'pagada')::boolean then '' else ' a cuenta' end, ', ') from jsonb_array_elements(v_out) x)
      || '). Carmen: apúntalo en Golden.', auth.uid());   -- 💬 chat y 🔔 móvil de todos (20261247f)
  return jsonb_build_object('ok', true, 'facturas', v_out);
end $$;


create or replace function public.aviso_cobro_banco()
returns trigger language plpgsql security definer set search_path = public as $$
declare r record;
begin
  for r in select n.codigo, sum(coalesce(n.importe, 0)) imp, string_agg(n.serie || '/' || n.numero, ', ' order by n.numero) fras, max(n.fecha_cobro) f
           from nuevos n where coalesce(n.nota, '') not like 'App:%' group by n.codigo loop
    perform public._aviso_cobro('🏦 Ha pagado ' || public._nombre_cli_golden(r.codigo),
      '🏦 ' || public._nombre_cli_golden(r.codigo) || ' ha pagado' || case when r.imp > 0 then ' ' || translate(to_char(r.imp, 'FM999G990D00'), ',.', '.,') || ' €' else '' end
        || ' (visto en el banco' || coalesce(' el ' || to_char(r.f, 'DD/MM/YYYY'), '') || '; Fra. ' || r.fras || '). Carmen: márcalo en Golden.',
      auth.uid());
  end loop;
  return null;
end $$;
drop trigger if exists aviso_cobro_banco on public.golden_cobros_confirmados;
create trigger aviso_cobro_banco after insert on public.golden_cobros_confirmados referencing new table as nuevos
  for each statement execute function public.aviso_cobro_banco();

-- Carmen: «✔ Ya está en Golden» en un pago a cuenta
create or replace function public.cobro_golden_hecho(p_id bigint)
returns void language plpgsql security definer set search_path = public as $$
begin
  if coalesce(public.rol_actual(), '') not in ('oficina', 'admin') then raise exception 'SIN_PERMISO'; end if;
  update cobros_golden set en_golden = true, en_golden_el = now() where id = p_id and not anulado;
end $$;
revoke all on function public.cobro_golden_hecho(bigint) from public, anon;
grant execute on function public.cobro_golden_hecho(bigint) to authenticated;
