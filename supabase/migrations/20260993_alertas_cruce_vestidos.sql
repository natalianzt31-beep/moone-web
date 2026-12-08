-- Alerta de "cruce" de vestidos: cuando entre la devolución de un alquiler
-- y el retiro siguiente del mismo vestido quedan menos de 3 días
-- (o directamente se superponen). Se avisa una sola vez por cada par de reservas.

create table if not exists public.alertas_cruce_vestidos (
  id uuid primary key default gen_random_uuid(),
  reserva_anterior_id uuid not null references public.reservations(id) on delete cascade,
  reserva_siguiente_id uuid not null references public.reservations(id) on delete cascade,
  alertado_at timestamptz not null default now(),
  unique (reserva_anterior_id, reserva_siguiente_id)
);

alter table public.alertas_cruce_vestidos enable row level security;

create or replace function public.cv_por_alertar()
returns table (
  reserva_anterior_id uuid,
  reserva_siguiente_id uuid,
  sku text,
  talle text,
  color text,
  clienta_anterior text,
  fecha_devolucion date,
  clienta_siguiente text,
  fecha_retiro_siguiente date,
  dias_entre integer
)
language sql
security definer
set search_path to 'public'
as $$
  with r as (
    select r.id, r.product_id, r.client_id, r.fecha_retiro, r.fecha_devolucion,
           lead(r.id)           over w as sig_id,
           lead(r.client_id)    over w as sig_client_id,
           lead(r.fecha_retiro) over w as sig_retiro
    from reservations r
    where r.estado <> 'cancelado'
      and coalesce(r.tipo, 'alquiler') = 'alquiler'
    window w as (partition by r.product_id order by r.fecha_retiro, r.created_at)
  )
  select r.id, r.sig_id, p.sku, p.talle, p.color,
         ca.nombre, r.fecha_devolucion,
         cs.nombre, r.sig_retiro,
         (r.sig_retiro - r.fecha_devolucion)::int
  from r
  join products p on p.id = r.product_id
  left join clients ca on ca.id = r.client_id
  left join clients cs on cs.id = r.sig_client_id
  where r.sig_id is not null
    and p.sku ilike 'VES-%'
    and r.sig_retiro - r.fecha_devolucion < 3
    and r.sig_retiro >= hoy_uy()
    and not exists (
      select 1 from alertas_cruce_vestidos a
      where a.reserva_anterior_id = r.id and a.reserva_siguiente_id = r.sig_id
    )
  order by r.sig_retiro, p.sku
$$;

create or replace function public.cv_marcar_alertados(p_anteriores uuid[], p_siguientes uuid[])
returns integer
language plpgsql
security definer
set search_path to 'public'
as $$
declare n int;
begin
  insert into alertas_cruce_vestidos (reserva_anterior_id, reserva_siguiente_id)
  select a, s from unnest(p_anteriores, p_siguientes) as t(a, s)
  on conflict do nothing;
  get diagnostics n = row_count; return n;
end $$;

revoke all on function public.cv_por_alertar() from public, anon, authenticated;
revoke all on function public.cv_marcar_alertados(uuid[], uuid[]) from public, anon, authenticated;

alter table public.email_log drop constraint if exists email_log_tipo_check;
alter table public.email_log add constraint email_log_tipo_check check (tipo = any (array[
  'confirmacion_reserva', 'recordatorio_retiro', 'eticket', 'recordatorio_devolucion',
  'pedido_resena', 'promocion', 'cuenta_existente', 'pago_recibido', 'alerta_arreglo',
  'cancelacion_reserva', 'alerta_cruce_vestido'
]));
