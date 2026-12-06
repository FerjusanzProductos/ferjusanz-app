-- 🎙️ Solo audio desde la tarjeta (Tito, 6/12/2026: «quiero la opción de enviar solo el audio, sin el formulario»).
-- La web (/tarjeta/) sube el audio a la carpeta privada primer-pedido-audios y llama aquí. El móvil y el negocio son opcionales.
-- Queda en primer_pedido (Comercial › Avisos › «Primeros pedidos», botón ▶) con notas «Solo audio» y un aviso para la oficina.
create or replace function public.web_solo_audio(p_audio text, p_telefono text default null, p_negocio text default null,
  p_prospecto uuid default null, p_trampa text default null)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare v_neg text; v_tel text; v_pro uuid; v_hoy date := (now() at time zone 'Europe/Madrid')::date;
begin
  if coalesce(p_trampa, '') <> '' then return jsonb_build_object('ok', true); end if; -- robot: se ignora en silencio
  -- Solo un audio que de verdad se ha subido a su carpeta
  if coalesce(p_audio, '') !~ '^[0-9a-f-]{36}\.[a-z0-9]{2,4}$'
     or not exists (select 1 from storage.objects where bucket_id = 'primer-pedido-audios' and name = p_audio) then
    return jsonb_build_object('ok', false, 'error', 'audio');
  end if;
  if exists (select 1 from public.primer_pedido where audio = p_audio) then return jsonb_build_object('ok', true); end if;
  if (select count(*) from public.primer_pedido where created_at > now() - interval '1 day') >= 40 then return jsonb_build_object('ok', false, 'error', 'muchos'); end if;
  v_tel := regexp_replace(coalesce(p_telefono, ''), '\D', '', 'g');
  if length(v_tel) = 11 and v_tel like '34%' then v_tel := substr(v_tel, 3); end if;
  if v_tel = '' then v_tel := null;
  elsif v_tel !~ '^[6789][0-9]{8}$' then return jsonb_build_object('ok', false, 'error', 'telefono'); end if;
  v_neg := left(nullif(trim(coalesce(p_negocio, '')), ''), 100);
  -- Contacto: el del enlace personal; si no, el del mismo móvil; si no y hay móvil, uno nuevo. Sin móvil, no se crea contacto.
  select id into v_pro from public.prospectos where id = p_prospecto;
  if v_pro is null and v_tel is not null then
    select id into v_pro from public.prospectos where regexp_replace(coalesce(telefono, ''), '\D', '', 'g') like '%' || v_tel order by created_at desc limit 1;
    if v_pro is null then
      insert into public.prospectos (nombre, tipo, telefono, fuente, estado, proximo_contacto)
      values (coalesce(v_neg, 'Audio de la tarjeta · ' || v_tel), 'otro', v_tel, 'Tarjeta: solo audio', 'interesado', v_hoy)
      returning id into v_pro;
    end if;
  end if;
  if v_pro is not null then
    update public.prospectos set estado = case when estado in ('nuevo', 'contactado') then 'interesado' else estado end, proximo_contacto = v_hoy where id = v_pro;
  end if;
  insert into public.primer_pedido (prospecto_id, negocio, tipo, telefono, notas, audio)
  values (v_pro, coalesce(v_neg, case when v_tel is null then 'Audio sin nombre' else 'Audio de ' || v_tel end), 'otro', coalesce(v_tel, ''), 'Solo audio', p_audio);
  insert into public.avisos (tipo, para, titulo, texto, fijado, caduca, creado_por)
  values ('aviso', 'equipo', '🎙️ Audio de ' || coalesce(v_neg, v_tel, 'un posible cliente'),
          'Ha mandado un audio desde la tarjeta' || case when v_tel is null then ' sin dejar móvil (quizá lo dice en el audio)' else '' end
          || '. Escúchalo en Comercial → Avisos → «Primeros pedidos» (botón ▶).', true, v_hoy + 3, null);
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.web_solo_audio(text, text, text, uuid, text) from public;
grant execute on function public.web_solo_audio(text, text, text, uuid, text) to anon, authenticated;
