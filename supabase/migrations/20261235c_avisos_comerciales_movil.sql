-- Avisos comerciales al móvil (Tito, 2/12/2026: «Alguien solicita tarifa también. Notificación en la aplicación… En cosas comerciales»).
-- Cuando entra algo comercial desde la web, notificación al móvil de admin y oficina con «🔔 Avisos» activados (y Jarvis por Telegram),
-- con la misma función aviso-oficina que ya avisa de las respuestas a los correos comerciales.
--  · primer_pedido (Calcule su tarifa / tarjeta)  · lista_ofertas (Lista de ofertas)  · prospectos nuevos del formulario de Contacto.
-- __REF__ = proyecto (real hvydnjaswdexttogsyen, pruebas pbeuxbwbpmlanbhhnpgy): se cambia al lanzarlo.

create or replace function public.avisar_movil(p_titulo text, p_texto text)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  perform net.http_post(
    url := 'https://__REF__.supabase.co/functions/v1/aviso-oficina',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-jarvis-cron', (select valor from public.jarvis_ajustes where clave = 'cron_secreto')),
    body := jsonb_build_object('titulo', left(p_titulo, 80), 'texto', left(p_texto, 1000)));
exception when others then null; -- un fallo del aviso nunca puede impedir guardar lo que manda el cliente
end $$;
revoke all on function public.avisar_movil(text, text) from public, anon, authenticated;

create or replace function public.avisar_movil_comercial()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if tg_table_name = 'primer_pedido' then
    perform public.avisar_movil('🧮 Piden tarifa: ' || new.negocio,
      coalesce(new.persona || ' · ', '') || coalesce(new.localidad || ' · ', '') || jsonb_array_length(new.productos) || ' productos'
      || case when new.audio is not null then ' · con audio' else '' end || '. Mírala en Comercial → Avisos → «Primeros pedidos».');
  elsif tg_table_name = 'lista_ofertas' then
    perform public.avisar_movil('⭐ Se apunta a la Lista de ofertas: ' || new.negocio,
      case when new.cliente_golden is not null then '⚠️ Ya parece cliente: ' || new.cliente_golden || '. ' else '' end
      || case when jsonb_array_length(new.productos) > 0 then 'Pregunta el precio de ' || jsonb_array_length(new.productos) || ' productos. ' else '' end
      || 'Apruébala en Comercial → ⭐ Recomendaciones.');
  elsif tg_table_name = 'prospectos' and new.fuente = 'Formulario de la web' then
    perform public.avisar_movil('✉️ Escriben desde la web: ' || new.nombre,
      left(coalesce(new.notas, ''), 300) || ' · Está en Comercial → Contactos.');
  end if;
  return new;
end $$;

drop trigger if exists avisar_movil on public.primer_pedido;
create trigger avisar_movil after insert on public.primer_pedido for each row execute function public.avisar_movil_comercial();
drop trigger if exists avisar_movil on public.lista_ofertas;
create trigger avisar_movil after insert on public.lista_ofertas for each row execute function public.avisar_movil_comercial();
drop trigger if exists avisar_movil on public.prospectos;
create trigger avisar_movil after insert on public.prospectos for each row when (new.fuente = 'Formulario de la web') execute function public.avisar_movil_comercial();
