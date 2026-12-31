import { NextResponse } from "next/server";
import { getSupabaseServiceClient, getSupabaseUserClient } from "@/lib/supabase/serviceClient";

/**
 * Libera un pago de venta pendiente (ej. transferencia que nunca llegó): la
 * prenda vuelve a estar disponible y se borra el pago pendiente.
 */
export async function POST(req: Request) {
  const authHeader = req.headers.get("authorization");
  const accessToken = authHeader?.replace(/^Bearer\s+/i, "");
  if (!accessToken) {
    return NextResponse.json({ error: "No autenticada." }, { status: 401 });
  }

  const userSupabase = getSupabaseUserClient(accessToken);
  const { data: esStaff } = await userSupabase.rpc("is_staff");
  if (!esStaff) {
    return NextResponse.json({ error: "No autorizada." }, { status: 403 });
  }

  let body: { paymentId?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Body inválido." }, { status: 400 });
  }

  const { paymentId } = body;
  if (!paymentId) {
    return NextResponse.json({ error: "Falta paymentId." }, { status: 400 });
  }

  const supabase = getSupabaseServiceClient();

  const { data: payment, error: paymentError } = await supabase
    .from("payments")
    .select("id, tipo, confirmado, product_id")
    .eq("id", paymentId)
    .single();

  if (paymentError || !payment) {
    return NextResponse.json({ error: "No encontramos ese pago." }, { status: 404 });
  }

  if (payment.tipo !== "venta" || payment.confirmado) {
    return NextResponse.json({ error: "Ese pago no se puede liberar." }, { status: 400 });
  }

  const { error: deleteError } = await supabase.from("payments").delete().eq("id", paymentId);
  if (deleteError) {
    return NextResponse.json({ error: deleteError.message }, { status: 500 });
  }

  if (payment.product_id) {
    await supabase
      .from("products")
      .update({ estado: "disponible" })
      .eq("id", payment.product_id)
      .eq("estado", "reservado");
  }

  return NextResponse.json({ ok: true });
}
