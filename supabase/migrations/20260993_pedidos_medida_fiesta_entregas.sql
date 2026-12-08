-- Agrega fecha de la fiesta, entregas hasta pagar el saldo y fechas de
-- pruebas/correcciones a los pedidos a medida.

alter table pedidos_medida
  add column if not exists fecha_fiesta date,
  add column if not exists fechas_entregas date[],
  add column if not exists fechas_pruebas date[];

drop view if exists pedidos_medida_cobros;

create view pedidos_medida_cobros as
select
  p.id,
  p.numero,
  p.estado,
  p.descripcion,
  p.fecha_fiesta,
  p.fechas_entregas,
  p.fechas_pruebas,
  p.fecha_retiro,
  p.monto_presupuestado,
  p.senia_requerida,
  coalesce(pg.pagado, 0::numeric) as pagado,
  p.monto_presupuestado - coalesce(pg.pagado, 0::numeric) as saldo,
  greatest(p.senia_requerida - coalesce(pg.pagado, 0::numeric), 0::numeric) as senia_pendiente,
  p.factura_numero,
  p.factura_fecha,
  p.created_at,
  c.id as client_id,
  c.nombre,
  c.documento as ci,
  c.email,
  c.celular
from pedidos_medida p
join clients c on c.id = p.client_id
left join (
  select pedido_medida_id, sum(monto) as pagado
  from payments
  where pedido_medida_id is not null and confirmado
  group by pedido_medida_id
) pg on pg.pedido_medida_id = p.id;

create or replace function pm_crear(
  p_nombre text,
  p_ci text,
  p_email text,
  p_celular text,
  p_monto numeric,
  p_descripcion text default null,
  p_senia_porcentaje numeric default 50,
  p_fecha_fiesta date default null,
  p_fechas_entregas date[] default null,
  p_fechas_pruebas date[] default null
)
returns uuid
language plpgsql
security definer
set search_path to 'public'
as $function$
declare v_client uuid; v_id uuid; v_email text := lower(trim(p_email)); v_ci text := nullif(regexp_replace(coalesce(p_ci,''),'[^0-9A-Za-z]','','g'),'');
begin
  perform _pm_exigir_rol('admin','modista');
  if coalesce(trim(p_nombre),'')='' or v_ci is null or coalesce(v_email,'')='' or coalesce(trim(p_celular),'')='' then
    raise exception 'Nombre, CI, mail y celular son obligatorios';
  end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'El mail no es válido'; end if;
  if p_monto is null or p_monto <= 0 then raise exception 'El monto presupuestado debe ser mayor a 0'; end if;
  select id into v_client from clients
   where lower(email)=v_email or regexp_replace(coalesce(documento,''),'[^0-9A-Za-z]','','g') = v_ci
   order by (lower(email)=v_email) desc limit 1;
  if v_client is null then
    insert into clients(nombre, celular, email, documento) values (trim(p_nombre), trim(p_celular), v_email, v_ci)
    returning id into v_client;
  else
    update clients set documento = coalesce(documento, v_ci), celular = coalesce(celular, trim(p_celular)),
                       email = coalesce(email, v_email) where id = v_client;
  end if;
  insert into pedidos_medida(client_id, descripcion, monto_presupuestado, senia_porcentaje, fecha_fiesta, fechas_entregas, fechas_pruebas)
  values (v_client, nullif(trim(p_descripcion),''), p_monto, p_senia_porcentaje, p_fecha_fiesta, p_fechas_entregas, p_fechas_pruebas) returning id into v_id;
  return v_id;
end $function$;
