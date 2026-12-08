-- Tito, 8/12/2026: «parece que no tiene memoria de Golden»: un pedido reenviado sin nombre de cliente,
-- ¿de quién puede ser? Los clientes que en Golden compran esos mismos productos (los productos raros pesan más
-- que las patatas, que las compra todo el mundo). Solo lee. La función whatsapp lo pone como sugerencia, nunca asigna.
create or replace function public.clientes_por_productos(p_ids uuid[], p_dias int default 90)
returns table (codigo text, nombre text, coinciden int, total int, ultima date)
language sql stable security definer set search_path = public as $$
  with cods as (select distinct p.codigo from productos p where p.id = any(p_ids) and p.codigo is not null),
  compra as (
    select f.cliente_codigo c, l.producto_codigo p, max(f.fecha) f
    from golden_lineas l join golden_facturas f on f.numero = l.factura_numero
    where f.fecha >= current_date - p_dias and not coalesce(f.borrador, false)
    group by 1, 2),
  df as (select p, count(*) n from compra group by 1),
  cesta as (select c, count(*) n from compra group by 1),
  sc as (
    select compra.c, sum(1 / ln(2 + df.n)) s, count(*)::int k, max(compra.f) u
    from compra join cods on cods.codigo = compra.p join df on df.p = compra.p
    group by 1)
  select sc.c, coalesce(cl.nombre_comercial, cl.nombre), sc.k, (select count(*) from cods)::int, sc.u
  from sc join cesta on cesta.c = sc.c join clientes cl on cl.codigo = sc.c and cl.activo is not false
  order by sc.s / sqrt(1 + cesta.n / 20.0) desc, sc.u desc limit 5
$$;
-- Solo la función whatsapp (service_role): lo que compra cada cliente no lo ve un repartidor ni el portal.
revoke all on function public.clientes_por_productos(uuid[], int) from public, anon, authenticated;
grant execute on function public.clientes_por_productos(uuid[], int) to service_role;
