import { NextResponse } from "next/server";
import { Preference } from "mercadopago";
import { getMercadoPagoConfig } from "@/lib/mercadopago";
import { getSupabaseServiceClient, getSupabaseUserClient } from "@/lib/supabase/serviceClient";
import { checkoutEnabled } from "@/lib/features";

/**
 * Preferencia de Mercado Pago para pagar de una sola vez todas las prendas
 * de venta definitiva del carrito. Cada prenda es un item de la preferencia
 * (Mercado Pago las muestra desglosadas), pero el cobro es uno solo.
 */
export async function POST(req: Request) {
  if (!checkoutEnabled) {
    return NextResponse.json({ error: "El pago online está desactivado." }, { status: 403 });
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
    .select("id")
    .eq("auth_user_id", user.id)
    .single();

  if (clientError || !client) {
    return NextResponse.json({ error: "No encontramos tu cuenta de clienta." }, { status: 400 });
  }

  const supabase = getSupabaseServiceClient();

  const { data: products, error: productsError } = await supabase
    .from("products")
    .select("id, nombre, precio_venta, estado")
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

  const origin = new URL(req.url).origin;

  // Igual que en la compra de un solo producto, nada se marca como vendido
  // acá: eso pasa recién cuando el webhook confirma el pago aprobado.
  try {
    const preference = await new Preference(getMercadoPagoConfig()).create({
      body: {
        items: products.map((p) => ({
          id: p.id,
          title: p.nombre,
          quantity: 1,
          unit_price: p.precio_venta!,
          currency_id: "UYU",
        })),
        metadata: {
          tipo: "venta_multiple",
          client_id: client.id,
          // JSON como string: la metadata de Mercado Pago es más confiable
          // con valores planos que con arrays/objetos anidados.
          items_json: JSON.stringify(
            products.map((p) => ({ product_id: p.id, precio_venta: p.precio_venta }))
          ),
        },
        back_urls: {
          success: `${origin}/mi-cuenta/compra-confirmada`,
          pending: `${origin}/mi-cuenta/compra-confirmada`,
          failure: `${origin}/mi-cuenta/compra-confirmada`,
        },
        auto_return: "approved",
        notification_url: `${origin}/api/webhooks/mercadopago`,
        payment_methods: { installments: 3 },
      },
    });

    return NextResponse.json({ initPoint: preference.init_point });
  } catch (err) {
    console.error("Error creando la preferencia de Mercado Pago (venta carrito)", err);
    return NextResponse.json(
      { error: "No se pudo iniciar el pago con Mercado Pago." },
      { status: 500 }
    );
  }
}
