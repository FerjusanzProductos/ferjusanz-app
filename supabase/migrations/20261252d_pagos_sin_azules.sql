-- Clientes azules (sin_iva): pagan siempre en efectivo, así que en sus albaranes no se pone cómo se pagaron (Tito, 09/12/2026:
-- «En los clientes azules no lo pongas eso porque siempre es en efectivo. Solo si deben»). Al cliente nunca se le enseña «lo debe».
create or replace function public._pago_alb(s text, n text) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('medio', p.medio, 'fecha', p.fecha) from albaran_pagos p
  where p.serie = s and p.numero = n and p.medio in ('datafono', 'efectivo', 'transferencia', 'recibo')
    and not exists (select 1 from clientes c where upper(c.codigo) = upper(p.cliente_codigo) and c.sin_iva)
$$;
revoke all on function public._pago_alb(text, text) from public, anon, authenticated;
-- No se le pregunta a Carmen por albaranes de clientes azules (los que aún no ha contestado)
delete from dudas d where d.tipo = 'albaran' and d.respuesta is null and d.nota is null
  and exists (select 1 from clientes c where upper(c.codigo) = upper(d.datos->>'cliente') and c.sin_iva);
