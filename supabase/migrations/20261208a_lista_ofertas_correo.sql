-- Altas de la Lista de ofertas: además del aviso al móvil y Telegram, correo a ferjusanzfacturas@gmail.com con todos los datos
-- (Tito, 8/12/2026: «lo quiero que llegue al 609 100 690 y que llegue al correo de ferjusanzfacturas@gmail.com»).
-- La dirección va fija dentro de aviso-oficina (correo: true); aquí no se elige a quién se manda.
-- __REF__ = proyecto (real hvydnjaswdexttogsyen, pruebas pbeuxbwbpmlanbhhnpgy): se cambia al lanzarlo.

create or replace function public.avisar_movil_correo(p_titulo text, p_texto text)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  perform net.http_post(
    url := 'https://__REF__.supabase.co/functions/v1/aviso-oficina',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-jarvis-cron', (select valor from public.jarvis_ajustes where clave = 'cron_secreto')),
    body := jsonb_build_object('titulo', left(p_titulo, 80), 'texto', left(p_texto, 3000), 'correo', true, 'ir', 'comercial'));
exception when others then null; -- un fallo del aviso nunca puede impedir guardar el alta
end $$;
revoke all on function public.avisar_movil_correo(text, text) from public, anon, authenticated;

create or replace function public.avisar_movil_comercial()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if tg_table_name = 'primer_pedido' then
    perform public.avisar_movil('🧮 Piden tarifa: ' || new.negocio,
      coalesce(new.persona || ' · ', '') || coalesce(new.localidad || ' · ', '') || jsonb_array_length(new.productos) || ' productos'
      || case when new.audio is not null then ' · con audio' else '' end || '. Mírala en Comercial → Avisos → «Primeros pedidos».');
  elsif tg_table_name = 'lista_ofertas' then
    perform public.avisar_movil_correo('⭐ Se apunta a la Lista de ofertas: ' || new.negocio,
      case when new.cliente_golden is not null then '⚠️ Ya parece cliente: ' || new.cliente_golden || '. ' else '' end
      || 'Apruébala en la app: Comercial → ⭐ Recomendaciones.'
      || E'\n\nNegocio: ' || new.negocio
      || coalesce(E'\nNombre: ' || nullif(new.persona, ''), '')
      || coalesce(E'\nCorreo: ' || nullif(new.email, ''), '')
      || coalesce(E'\nMóvil: ' || nullif(new.telefono, ''), '')
      || case when jsonb_array_length(new.productos) > 0 then E'\nQuiere saber el precio de: '
           || (select string_agg(e ->> 'nombre', ', ') from jsonb_array_elements(new.productos) e) else '' end
      || coalesce(E'\nOtros: ' || nullif(new.otros, ''), ''));
  elsif tg_table_name = 'prospectos' and new.fuente = 'Formulario de la web' then
    perform public.avisar_movil('✉️ Escriben desde la web: ' || new.nombre,
      left(coalesce(new.notas, ''), 300) || ' · Está en Comercial → Contactos.');
  end if;
  return new;
end $$;
