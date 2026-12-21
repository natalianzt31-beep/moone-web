import "server-only";
import { getSupabaseServiceClient } from "@/lib/supabase/serviceClient";
import { enviarRecordatorioDevolucion } from "@/lib/email/reservas";
import { resendConfigurado } from "@/lib/email/resend";

type Producto = { nombre: string };
type Cliente = { nombre: string; email: string | null };

type FilaReserva = {
  id: string;
  pedido_id: string;
  fecha_devolucion: string;
  products: Producto | Producto[] | null;
  clients: Cliente | Cliente[] | null;
};

function primero<T>(valor: T | T[] | null): T | null {
  return Array.isArray(valor) ? (valor[0] ?? null) : valor;
}

function hoyEnMontevideo(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "America/Montevideo" });
}

/**
 * Busca reservas que devuelven hoy (prenda retirada, todavía no devuelta)
 * y manda un recordatorio por pedido, juntando todas sus prendas en un
 * solo mail — así la clienta trae todo de una vez y queda listo para
 * mandar junto a la tintorería. Usa email_log para no mandarlo dos veces
 * si el cron se dispara de nuevo el mismo día.
 */
export async function enviarRecordatoriosDeDevolucion(): Promise<{
  enviados: number;
  sinEmail: number;
}> {
  if (!resendConfigurado()) {
    return { enviados: 0, sinEmail: 0 };
  }

  const supabase = getSupabaseServiceClient();
  const fecha = hoyEnMontevideo();

  const { data, error } = await supabase
    .from("reservations")
    .select("id, pedido_id, fecha_devolucion, products(nombre), clients(nombre, email)")
    .eq("fecha_devolucion", fecha)
    .eq("estado", "retirado");

  const reservas = (data ?? []) as unknown as FilaReserva[];
  if (error || reservas.length === 0) {
    return { enviados: 0, sinEmail: 0 };
  }

  const porPedido = new Map<string, FilaReserva[]>();
  for (const reserva of reservas) {
    const lista = porPedido.get(reserva.pedido_id) ?? [];
    lista.push(reserva);
    porPedido.set(reserva.pedido_id, lista);
  }

  let enviados = 0;
  let sinEmail = 0;

  for (const [pedidoId, items] of porPedido) {
    const cliente = primero(items[0].clients);
    if (!cliente?.email) {
      sinEmail += 1;
      continue;
    }

    const reservationIds = items.map((r) => r.id);

    const { data: yaEnviado } = await supabase
      .from("email_log")
      .select("id")
      .eq("tipo", "recordatorio_devolucion")
      .in("reservation_id", reservationIds)
      .limit(1);

    if (yaEnviado && yaEnviado.length > 0) continue;

    const itemsNombres = items.map((r) => primero(r.products)?.nombre ?? "tu prenda");

    const resultado = await enviarRecordatorioDevolucion({
      pedidoId,
      reservationIds,
      clienteEmail: cliente.email,
      clienteNombre: cliente.nombre,
      itemsNombres,
      fechaDevolucion: fecha,
    });

    if (resultado.ok) enviados += 1;
  }

  return { enviados, sinEmail };
}
