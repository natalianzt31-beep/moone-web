import { NextResponse } from "next/server";
import { getSupabaseServiceClient, getSupabaseUserClient } from "@/lib/supabase/serviceClient";
import { checkoutEnabled } from "@/lib/features";
import { enviarAvisoTransferenciaPendiente } from "@/lib/email/ventas";

/**
 * Venta: la clienta elige pagar por transferencia bancaria todas las
 * prendas de venta del carrito de una sola vez. Se reservan todas (para que
 * no las compre otra persona mientras tanto) y se carga un pago pendiente
 * por cada una (confirmado:false) — Natalia los confirma desde
 * /admin/ventas-pendientes cuando ve la transferencia acreditada.
 */
export async function POST(req: Request) {
  if (!checkoutEnabled) {
    return NextResponse.json({ error: "El pago está desactivado." }, { status: 403 });
  }

  const authHeader = req.headers.get("authorization");
  const accessToken = authHeader?.replace(/^Bearer\s+/i, "");

  if (!accessToken) {
    return NextResponse.json({ error: "No autenticada." }, { status: 401 });
  }

  let body: { productIds?: string[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Body inválido." }, { status: 400 });
  }

  const { productIds } = body;
  if (!productIds || productIds.length === 0) {
    return NextResponse.json({ error: "Falta productIds." }, { status: 400 });
  }

  const userSupabase = getSupabaseUserClient(accessToken);

  const {
    data: { user },
    error: userError,
  } = await userSupabase.auth.getUser();

  if (userError || !user) {
    return NextResponse.json({ error: "Sesión inválida." }, { status: 401 });
  }

  const { data: client, error: clientError } = await userSupabase
    .from("clients")
    .select("id, nombre, email")
    .eq("auth_user_id", user.id)
    .single();

  if (clientError || !client) {
    return NextResponse.json({ error: "No encontramos tu cuenta de clienta." }, { status: 400 });
  }

  const supabase = getSupabaseServiceClient();

  const { data: products, error: productsError } = await supabase
    .from("products")
    .select("id, sku, nombre, talle, color, precio_venta, estado")
    .in("id", productIds);

  if (productsError || !products || products.length !== productIds.length) {
    return NextResponse.json({ error: "No encontramos alguna de esas prendas." }, { status: 404 });
  }

  const noDisponible = products.find((p) => p.estado !== "disponible" || p.precio_venta == null);
  if (noDisponible) {
    return NextResponse.json(
      { error: `"${noDisponible.nombre}" ya no está disponible.` },
      { status: 409 }
    );
  }

  // Reserva todas las prendas antes de cargar los pagos pendientes. Si
  // alguna no se puede reservar (la ganó otra clienta en el medio), se
  // liberan las que sí se habían reservado y no se carga ningún pago.
  const reservadas: string[] = [];
  for (const product of products) {
    const { data: reservada, error: updateError } = await supabase
      .from("products")
      .update({ estado: "reservado" })
      .eq("id", product.id)
      .eq("estado", "disponible")
      .select("id");

    if (updateError || !reservada || reservada.length === 0) {
      if (reservadas.length > 0) {
        await supabase.from("products").update({ estado: "disponible" }).in("id", reservadas);
      }
      return NextResponse.json(
        { error: `"${product.nombre}" ya no está disponible.` },
        { status: 409 }
      );
    }
    reservadas.push(product.id);
  }

  const { data: payments, error: paymentError } = await supabase
    .from("payments")
    .insert(
      products.map((p) => ({
        product_id: p.id,
        client_id: client.id,
        tipo: "venta",
        medio: "transferencia",
        monto: p.precio_venta,
        confirmado: false,
      }))
    )
    .select("id");

  if (paymentError || !payments || payments.length !== products.length) {
    // Revertir el hold si no se pudieron cargar los pagos pendientes.
    await supabase.from("products").update({ estado: "disponible" }).in("id", reservadas);
    return NextResponse.json(
      { error: paymentError?.message ?? "No se pudo registrar el pedido." },
      { status: 500 }
    );
  }

  for (const product of products) {
    await enviarAvisoTransferenciaPendiente({
      sku: product.sku,
      nombre: product.nombre,
      talle: product.talle,
      color: product.color,
      monto: product.precio_venta!,
      clienteNombre: client.nombre,
      clienteEmail: client.email,
    });
  }

  return NextResponse.json({ ok: true, paymentIds: payments.map((p) => p.id) });
}
