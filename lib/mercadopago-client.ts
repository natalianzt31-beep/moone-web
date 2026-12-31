import { getSupabaseClient } from "@/lib/supabase/client";

/**
 * Pide al backend que cree la preferencia de pago de Mercado Pago para la
 * seña de un alquiler y devuelve la URL de pago. No crea la reserva: eso
 * pasa recién cuando Mercado Pago confirma el pago vía webhook.
 */
export async function crearPreferenciaReserva({
  productId,
  fechaRetiro,
  fechaDevolucion,
  tipoPago,
}: {
  productId: string;
  fechaRetiro: string;
  fechaDevolucion: string;
  tipoPago?: "senia" | "total";
}): Promise<string> {
  const { data: sessionData } = await getSupabaseClient().auth.getSession();
  const accessToken = sessionData.session?.access_token;
  if (!accessToken) {
    throw new Error("Tu sesión expiró. Volvé a iniciar sesión e intentá de nuevo.");
  }

  const res = await fetch("/api/mercadopago/crear-preferencia", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({ productId, fechaRetiro, fechaDevolucion, tipoPago }),
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error ?? "No se pudo iniciar el pago.");
  }

  return json.initPoint as string;
}

/**
 * Pide al backend que cree UNA preferencia de pago de Mercado Pago para la
 * seña de varias prendas de alquiler juntas (ej. vestido + sandalias),
 * opcionalmente con un código de descuento. Las reservas (todas con el
 * mismo pedido_id) recién se crean cuando el webhook confirma el pago.
 */
export async function crearPreferenciaCarrito({
  productIds,
  fechaRetiro,
  fechaDevolucion,
  promoCode,
  tipoPago,
}: {
  productIds: string[];
  fechaRetiro: string;
  fechaDevolucion: string;
  promoCode?: string;
  tipoPago?: "senia" | "total";
}): Promise<string> {
  const { data: sessionData } = await getSupabaseClient().auth.getSession();
  const accessToken = sessionData.session?.access_token;
  if (!accessToken) {
    throw new Error("Tu sesión expiró. Volvé a iniciar sesión e intentá de nuevo.");
  }

  const res = await fetch("/api/mercadopago/crear-preferencia-carrito", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({ productIds, fechaRetiro, fechaDevolucion, promoCode, tipoPago }),
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error ?? "No se pudo iniciar el pago.");
  }

  return json.initPoint as string;
}

/**
 * Pide al backend que cree la preferencia de pago de Mercado Pago para
 * comprar una prenda en venta definitiva (100% del precio, sin fechas).
 * Tampoco crea nada en la base: eso pasa recién cuando el webhook confirma
 * el pago.
 */
export async function crearPreferenciaVenta({
  productId,
}: {
  productId: string;
}): Promise<string> {
  const { data: sessionData } = await getSupabaseClient().auth.getSession();
  const accessToken = sessionData.session?.access_token;
  if (!accessToken) {
    throw new Error("Tu sesión expiró. Volvé a iniciar sesión e intentá de nuevo.");
  }

  const res = await fetch("/api/mercadopago/crear-preferencia-venta", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({ productId }),
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error ?? "No se pudo iniciar el pago.");
  }

  return json.initPoint as string;
}

/**
 * Pide al backend que cree UNA preferencia de pago de Mercado Pago para
 * comprar de una sola vez todas las prendas de venta definitiva del
 * carrito. Tampoco crea nada en la base: eso pasa recién cuando el webhook
 * confirma el pago.
 */
export async function crearPreferenciaVentaCarrito({
  productIds,
}: {
  productIds: string[];
}): Promise<string> {
  const { data: sessionData } = await getSupabaseClient().auth.getSession();
  const accessToken = sessionData.session?.access_token;
  if (!accessToken) {
    throw new Error("Tu sesión expiró. Volvé a iniciar sesión e intentá de nuevo.");
  }

  const res = await fetch("/api/mercadopago/crear-preferencia-venta-carrito", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({ productIds }),
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error ?? "No se pudo iniciar el pago.");
  }

  return json.initPoint as string;
}
