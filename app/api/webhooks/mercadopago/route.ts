import { NextResponse } from "next/server";
import { Payment } from "mercadopago";
import { getMercadoPagoConfig } from "@/lib/mercadopago";
import { getSupabaseServiceClient } from "@/lib/supabase/serviceClient";
import { facturarYEnviar } from "@/lib/facturacion";
import {
  enviarMailConfirmacionReserva,
  enviarAvisoReservaInterno,
  enviarAlertaPagoSinReserva,
} from "@/lib/email/reservas";
import { enviarAvisoVenta } from "@/lib/email/ventas";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Factura el alquiler y suma el sellito de fidelidad — "el final" de la
 * operación. Se usa tanto cuando se paga el saldo por separado más
 * adelante (procesarPagoSaldo) como cuando la clienta elige pagar el 100%
 * de entrada (procesarPagoAlquiler / procesarPagoAlquilerMultiple), caso en
 * el que no hay un pago de saldo posterior que dispare esto.
 */
async function facturarAlquilerYSumarFidelidad(
  supabase: SupabaseClient,
  params: {
    reservationId: string;
    clientId: string;
    precioTotal: number;
    productoSku: string | null;
    productoNombre: string | null;
    clienteNombre: string;
    clienteEmail: string | null;
    clienteDocumento: string | null;
  }
) {
  const resultado = await facturarYEnviar({
    cliente: { nombre: params.clienteNombre, documento: params.clienteDocumento },
    clienteEmail: params.clienteEmail,
    medioPago: "mercado_pago",
    codigoProducto: params.productoSku ?? "ALQUILER",
    descripcion: `Alquiler — ${params.productoNombre ?? "prenda"}`,
    total: params.precioTotal,
    reservationId: params.reservationId,
  });

  await supabase
    .from("reservations")
    .update({
      eticket_generado: resultado.eticket_generado,
      eticket_url: resultado.eticket_url,
      eticket_numero: resultado.eticket_numero,
    })
    .eq("id", params.reservationId);

  const { error: sellitoError } = await supabase.rpc("increment_alquileres_completados_sistema", {
    p_client_id: params.clientId,
  });
  if (sellitoError) {
    console.error("[sellitos] no se pudo sumar el sellito", sellitoError);
  }
}

async function procesarPagoAlquiler(
  supabase: SupabaseClient,
  payment: { id?: string | number; transaction_amount?: number },
  metadata: Record<string, unknown>
) {
  const productId = metadata.product_id as string | undefined;
  const clientId = metadata.client_id as string | undefined;
  const fechaRetiro = metadata.fecha_retiro as string | undefined;
  const fechaDevolucion = metadata.fecha_devolucion as string | undefined;
  const precioTotal = Number(metadata.precio_total ?? 0);
  const senia = Number(metadata.senia ?? payment.transaction_amount ?? 0);

  if (!productId || !clientId || !fechaRetiro || !fechaDevolucion) {
    console.error("Webhook de Mercado Pago (alquiler) aprobado sin metadata completa", {
      paymentId: payment.id,
      metadata,
    });
    return;
  }

  // Si pagó el 100% de entrada (en vez de la seña), no queda saldo
  // pendiente: la reserva ya nace facturada, igual que cuando el saldo se
  // paga por separado más adelante.
  const pagoCompleto = senia >= precioTotal;

  // La reserva recién se crea acá, con el pago ya aprobado. Si alguien
  // abandona el pago a mitad de camino, nunca llega a este punto y no
  // queda ninguna reserva fantasma bloqueando el producto.
  const { data: reservation, error: reservationError } = await supabase
    .from("reservations")
    .insert({
      product_id: productId,
      client_id: clientId,
      fecha_retiro: fechaRetiro,
      fecha_devolucion: fechaDevolucion,
      estado: "reservado",
      precio_total: precioTotal,
      senia,
      senia_confirmada: true,
      medio_pago: "mercado_pago",
      saldo_pagado: pagoCompleto,
      saldo_pagado_fecha: pagoCompleto ? new Date().toISOString() : null,
      origen: "web",
    })
    .select("id, pedido_id")
    .single();

  if (reservationError || !reservation) {
    // El pago ya está aprobado (Mercado Pago ya le cobró a la clienta) pero
    // no pudimos crear la reserva (ej. esas fechas se ocuparon mientras
    // pagaba, o un reintento del webhook llega después de que el primero
    // ya tuvo éxito). Requiere revisión manual: no hay forma automática
    // segura de reembolsar ni reasignar desde acá. Antes esto solo quedaba
    // en los logs de Vercel — ahora también avisa por mail a contacto@.
    console.error(
      "Pago de Mercado Pago aprobado pero no se pudo crear la reserva — revisar manualmente",
      reservationError,
      { paymentId: payment.id, productId, clientId, fechaRetiro, fechaDevolucion, senia }
    );

    // Mercado Pago reintenta la notificación del mismo pago más de una vez;
    // si el primer intento ya creó la reserva, este choque contra la
    // exclusion constraint es un duplicado inofensivo, no una reserva
    // perdida — no corresponde alertar a Natalia por eso.
    const { data: yaExistia } = await supabase
      .from("reservations")
      .select("id")
      .eq("product_id", productId)
      .eq("client_id", clientId)
      .eq("fecha_retiro", fechaRetiro)
      .eq("fecha_devolucion", fechaDevolucion)
      .maybeSingle();

    if (!yaExistia) {
      const [{ data: productoAlerta }, { data: clienteAlerta }] = await Promise.all([
        supabase.from("products").select("sku, nombre").eq("id", productId).maybeSingle(),
        supabase.from("clients").select("nombre, email").eq("id", clientId).maybeSingle(),
      ]);
      await enviarAlertaPagoSinReserva({
        paymentId: payment.id ?? "—",
        productoSku: productoAlerta?.sku,
        productoNombre: productoAlerta?.nombre,
        clienteNombre: clienteAlerta?.nombre,
        clienteEmail: clienteAlerta?.email,
        fechaRetiro,
        fechaDevolucion,
        monto: senia,
        motivo: reservationError?.message ?? "Error desconocido",
      });
    }
    return;
  }

  const { error: insertPaymentError } = await supabase.from("payments").insert({
    reservation_id: reservation.id,
    medio: "mercado_pago",
    tipo: "seña",
    monto: payment.transaction_amount ?? senia,
    mp_payment_id: String(payment.id),
  });

  if (insertPaymentError) {
    console.error("No se pudo registrar el pago", insertPaymentError);
  }

  if (pagoCompleto) {
    const [{ data: producto }, { data: cliente }] = await Promise.all([
      supabase.from("products").select("sku, nombre").eq("id", productId).single(),
      supabase.from("clients").select("nombre, email, documento").eq("id", clientId).single(),
    ]);

    await facturarAlquilerYSumarFidelidad(supabase, {
      reservationId: reservation.id,
      clientId,
      precioTotal,
      productoSku: producto?.sku ?? null,
      productoNombre: producto?.nombre ?? null,
      clienteNombre: cliente?.nombre ?? "Clienta",
      clienteEmail: cliente?.email ?? null,
      clienteDocumento: cliente?.documento ?? null,
    });
  }

  if (reservation.pedido_id) {
    const resultado = await enviarMailConfirmacionReserva(reservation.pedido_id);
    await supabase
      .from("reservations")
      .update({
        senia_avisada: resultado.ok,
        senia_avisada_fecha: resultado.ok ? new Date().toISOString() : null,
      })
      .eq("pedido_id", reservation.pedido_id);
    const avisoInterno = await enviarAvisoReservaInterno(reservation.pedido_id);
    if (!avisoInterno.ok) {
      console.error("No se pudo mandar el aviso interno de reserva", avisoInterno.reason, {
        pedidoId: reservation.pedido_id,
      });
    }
  }
}

async function procesarPagoAlquilerMultiple(
  supabase: SupabaseClient,
  payment: { id?: string | number; transaction_amount?: number },
  metadata: Record<string, unknown>
) {
  const pedidoId = metadata.pedido_id as string | undefined;
  const clientId = metadata.client_id as string | undefined;
  const fechaRetiro = metadata.fecha_retiro as string | undefined;
  const fechaDevolucion = metadata.fecha_devolucion as string | undefined;
  const promoCodigo = (metadata.promo_codigo as string | null) ?? null;
  const itemsJson = metadata.items_json as string | undefined;

  let items: { product_id: string; precio_total: number; senia: number }[] = [];
  try {
    items = itemsJson ? JSON.parse(itemsJson) : [];
  } catch {
    items = [];
  }

  if (!pedidoId || !clientId || !fechaRetiro || !fechaDevolucion || items.length === 0) {
    console.error("Webhook de Mercado Pago (alquiler múltiple) aprobado sin metadata completa", {
      paymentId: payment.id,
      metadata,
    });
    return;
  }

  // Idempotencia adicional: si Mercado Pago reintenta la notificación y por
  // lo que sea la fila de payments con este mp_payment_id no se llegó a
  // escribir la primera vez, este pedido_id ya identifica de forma única
  // a esta preferencia — no se vuelve a crear nada.
  const { data: yaExiste } = await supabase
    .from("reservations")
    .select("id")
    .eq("pedido_id", pedidoId)
    .limit(1)
    .maybeSingle();

  if (yaExiste) {
    return;
  }

  // La reserva recién se crea acá, con el pago ya aprobado — igual que el
  // alquiler de un solo producto. Si para algún ítem se pagó el 100% de
  // entrada (en vez de la seña), esa reserva ya nace sin saldo pendiente.
  const { data: reservas, error: reservasError } = await supabase
    .from("reservations")
    .insert(
      items.map((item) => ({
        product_id: item.product_id,
        client_id: clientId,
        fecha_retiro: fechaRetiro,
        fecha_devolucion: fechaDevolucion,
        estado: "reservado",
        precio_total: item.precio_total,
        senia: item.senia,
        senia_confirmada: true,
        medio_pago: "mercado_pago",
        pedido_id: pedidoId,
        saldo_pagado: item.senia >= item.precio_total,
        saldo_pagado_fecha: item.senia >= item.precio_total ? new Date().toISOString() : null,
        origen: "web",
      }))
    )
    .select("id");

  if (reservasError || !reservas || reservas.length !== items.length) {
    // El pago ya está aprobado pero no pudimos crear alguna reserva (ej.
    // esas fechas se ocuparon mientras pagaba). Requiere revisión manual.
    // Acá sí es un caso real (no un reintento duplicado: eso ya se filtró
    // arriba con el chequeo de "yaExiste" por pedido_id), así que siempre
    // avisa por mail a contacto@.
    console.error(
      "Pago de Mercado Pago (alquiler múltiple) aprobado pero no se pudieron crear todas las reservas — revisar manualmente",
      reservasError,
      { paymentId: payment.id, pedidoId, clientId, items }
    );

    const [{ data: productosAlerta }, { data: clienteAlerta }] = await Promise.all([
      supabase
        .from("products")
        .select("sku, nombre")
        .in(
          "id",
          items.map((item) => item.product_id)
        ),
      supabase.from("clients").select("nombre, email").eq("id", clientId).maybeSingle(),
    ]);
    await enviarAlertaPagoSinReserva({
      paymentId: payment.id ?? "—",
      productoNombre: (productosAlerta ?? []).map((p) => `${p.sku} · ${p.nombre}`).join(", "),
      clienteNombre: clienteAlerta?.nombre,
      clienteEmail: clienteAlerta?.email,
      fechaRetiro,
      fechaDevolucion,
      monto: items.reduce((suma, item) => suma + item.senia, 0),
      motivo: reservasError?.message ?? "No se crearon todas las reservas del pedido",
    });
    return;
  }

  // El mp_payment_id solo se guarda en el primer pago del pedido: la
  // columna es única y este cobro de Mercado Pago cubre a todas las
  // reservas del pedido por igual.
  const pagos = reservas.map((r, i) => ({
    reservation_id: r.id,
    medio: "mercado_pago",
    tipo: "seña",
    monto: items[i].senia,
    mp_payment_id: i === 0 ? String(payment.id) : null,
  }));

  const { error: insertPaymentError } = await supabase.from("payments").insert(pagos);
  if (insertPaymentError) {
    console.error("No se pudo registrar el pago del pedido", insertPaymentError);
  }

  if (promoCodigo) {
    const { error: promoError } = await supabase.rpc("increment_promo_code_uso", {
      p_codigo: promoCodigo,
    });
    if (promoError) {
      console.error("No se pudo registrar el uso del código de descuento", promoError);
    }
  }

  const itemsPagadosAlCien = items
    .map((item, i) => ({ item, reservaId: reservas[i].id }))
    .filter(({ item }) => item.senia >= item.precio_total);

  if (itemsPagadosAlCien.length > 0) {
    const [{ data: productos }, { data: cliente }] = await Promise.all([
      supabase
        .from("products")
        .select("id, sku, nombre")
        .in(
          "id",
          itemsPagadosAlCien.map(({ item }) => item.product_id)
        ),
      supabase.from("clients").select("nombre, email, documento").eq("id", clientId).single(),
    ]);

    for (const { item, reservaId } of itemsPagadosAlCien) {
      const producto = productos?.find((p) => p.id === item.product_id);
      await facturarAlquilerYSumarFidelidad(supabase, {
        reservationId: reservaId,
        clientId,
        precioTotal: item.precio_total,
        productoSku: producto?.sku ?? null,
        productoNombre: producto?.nombre ?? null,
        clienteNombre: cliente?.nombre ?? "Clienta",
        clienteEmail: cliente?.email ?? null,
        clienteDocumento: cliente?.documento ?? null,
      });
    }
  }

  const resultado = await enviarMailConfirmacionReserva(pedidoId);
  await supabase
    .from("reservations")
    .update({
      senia_avisada: resultado.ok,
      senia_avisada_fecha: resultado.ok ? new Date().toISOString() : null,
    })
    .eq("pedido_id", pedidoId);
  const avisoInterno = await enviarAvisoReservaInterno(pedidoId);
  if (!avisoInterno.ok) {
    console.error("No se pudo mandar el aviso interno de reserva (pedido múltiple)", avisoInterno.reason, {
      pedidoId,
    });
  }
}

async function procesarPagoSaldo(
  supabase: SupabaseClient,
  payment: { id?: string | number; transaction_amount?: number },
  metadata: Record<string, unknown>
) {
  const reservationId = metadata.reservation_id as string | undefined;

  if (!reservationId) {
    console.error("Webhook de Mercado Pago (saldo) aprobado sin metadata completa", {
      paymentId: payment.id,
      metadata,
    });
    return;
  }

  const { data: reserva, error: reservaError } = await supabase
    .from("reservations")
    .select(
      "id, client_id, precio_total, saldo_pagado, products(sku, nombre), clients(nombre, email, documento)"
    )
    .eq("id", reservationId)
    .single();

  if (reservaError || !reserva) {
    console.error(
      "Pago de saldo aprobado pero no encontramos la reserva — revisar manualmente",
      reservaError,
      { paymentId: payment.id, reservationId }
    );
    return;
  }

  if (reserva.saldo_pagado) {
    // Ya estaba marcado (ej. lo cargó la vendedora a mano mientras la
    // clienta pagaba online) — no duplicar el pago ni la factura.
    return;
  }

  const monto = payment.transaction_amount ?? reserva.precio_total;

  const { error: insertPaymentError } = await supabase.from("payments").insert({
    reservation_id: reservationId,
    tipo: "saldo",
    medio: "mercado_pago",
    monto,
    mp_payment_id: String(payment.id),
  });

  if (insertPaymentError) {
    console.error("No se pudo registrar el pago de saldo", insertPaymentError);
  }

  const { error: updateError } = await supabase
    .from("reservations")
    .update({
      saldo_pagado: true,
      saldo_pagado_fecha: new Date().toISOString(),
      medio_pago: "mercado_pago",
    })
    .eq("id", reservationId);

  if (updateError) {
    console.error("No se pudo marcar el saldo como pagado", updateError);
    return;
  }

  const producto = Array.isArray(reserva.products) ? reserva.products[0] : reserva.products;
  const cliente = Array.isArray(reserva.clients) ? reserva.clients[0] : reserva.clients;

  // El saldo es "el final" del alquiler: recién acá se factura.
  await facturarAlquilerYSumarFidelidad(supabase, {
    reservationId,
    clientId: reserva.client_id,
    precioTotal: reserva.precio_total,
    productoSku: producto?.sku ?? null,
    productoNombre: producto?.nombre ?? null,
    clienteNombre: cliente?.nombre ?? "Clienta",
    clienteEmail: cliente?.email ?? null,
    clienteDocumento: cliente?.documento ?? null,
  });
}

async function procesarPagoVenta(
  supabase: SupabaseClient,
  payment: { id?: string | number; transaction_amount?: number },
  metadata: Record<string, unknown>
) {
  const productId = metadata.product_id as string | undefined;
  const clientId = metadata.client_id as string | undefined;
  const precioVenta = Number(metadata.precio_venta ?? payment.transaction_amount ?? 0);

  if (!productId || !clientId) {
    console.error("Webhook de Mercado Pago (venta) aprobado sin metadata completa", {
      paymentId: payment.id,
      metadata,
    });
    return;
  }

  const monto = payment.transaction_amount ?? precioVenta;

  const { data: pagoInsertado, error: insertPaymentError } = await supabase
    .from("payments")
    .insert({
      product_id: productId,
      client_id: clientId,
      medio: "mercado_pago",
      tipo: "venta",
      monto,
      mp_payment_id: String(payment.id),
    })
    .select("id")
    .single();

  if (insertPaymentError) {
    console.error("No se pudo registrar el pago de venta", insertPaymentError);
  }

  // Lee el stock actual antes de descontar: hay prendas únicas (stock 1,
  // se sacan de la web apenas se venden) y artículos con varias unidades
  // del mismo talle (ej. medias), que deben seguir publicados con el
  // stock restante hasta agotarse.
  const { data: productoActual, error: fetchError } = await supabase
    .from("products")
    .select("id, sku, nombre, categoria, talle, color, estado, stock")
    .eq("id", productId)
    .single();

  if (fetchError || !productoActual) {
    console.error("No se encontró la prenda para descontar stock", { productId, fetchError });
    return;
  }

  if (productoActual.estado !== "disponible" || (productoActual.stock ?? 0) <= 0) {
    console.error(
      "Pago de venta aprobado pero la prenda ya no estaba disponible — posible doble venta, revisar manualmente",
      { paymentId: payment.id, productId, clientId }
    );
    return;
  }

  const stockRestante = (productoActual.stock ?? 1) - 1;

  // Optimistic lock sobre el stock leído: si otra venta lo descontó en el
  // medio, esta actualización no afecta filas y lo tratamos como carrera.
  const { data: actualizado, error: updateError } = await supabase
    .from("products")
    .update({
      stock: stockRestante,
      estado: stockRestante > 0 ? "disponible" : "baja_definitiva",
      disponible: stockRestante > 0,
      visible_web: stockRestante > 0,
    })
    .eq("id", productId)
    .eq("stock", productoActual.stock)
    .select("id, sku, nombre, categoria, talle, color");

  if (updateError) {
    console.error("No se pudo marcar la prenda como vendida", updateError);
    return;
  }

  if (!actualizado || actualizado.length === 0) {
    console.error(
      "Pago de venta aprobado pero el stock cambió antes de poder descontarlo — posible doble venta, revisar manualmente",
      { paymentId: payment.id, productId, clientId }
    );
    return;
  }

  // Venta = 100% pagado ya: es "el final" de la operación, así que se
  // factura de inmediato (a diferencia del alquiler, que factura recién al
  // pagar el saldo).
  if (pagoInsertado) {
    const { data: cliente } = await supabase
      .from("clients")
      .select("nombre, email, documento")
      .eq("id", clientId)
      .single();

    const producto = actualizado[0];
    const resultado = await facturarYEnviar({
      cliente: { nombre: cliente?.nombre ?? "Clienta", documento: cliente?.documento ?? null },
      clienteEmail: cliente?.email ?? null,
      medioPago: "mercado_pago",
      codigoProducto: producto.sku ?? "VENTA",
      descripcion: `Venta — ${producto.nombre ?? "prenda"}`,
      total: monto,
    });

    await supabase
      .from("payments")
      .update({
        eticket_generado: resultado.eticket_generado,
        eticket_url: resultado.eticket_url,
        eticket_numero: resultado.eticket_numero,
      })
      .eq("id", pagoInsertado.id);

    const avisoVenta = await enviarAvisoVenta({
      sku: producto.sku,
      nombre: producto.nombre,
      talle: producto.talle,
      color: producto.color,
      monto,
      medioPago: "Mercado Pago",
      clienteNombre: cliente?.nombre ?? "Clienta",
      stockRestante,
    });
    if (!avisoVenta.ok) {
      console.error("No se pudo mandar el aviso interno de venta", avisoVenta.reason, {
        paymentId: payment.id,
        productId,
      });
    }
  }
}

async function procesarPagoVentaMultiple(
  supabase: SupabaseClient,
  payment: { id?: string | number; transaction_amount?: number },
  metadata: Record<string, unknown>
) {
  const clientId = metadata.client_id as string | undefined;
  const itemsJson = metadata.items_json as string | undefined;

  let items: { product_id: string; precio_venta: number }[] = [];
  try {
    items = itemsJson ? JSON.parse(itemsJson) : [];
  } catch {
    items = [];
  }

  if (!clientId || items.length === 0) {
    console.error("Webhook de Mercado Pago (venta múltiple) aprobado sin metadata completa", {
      paymentId: payment.id,
      metadata,
    });
    return;
  }

  const { data: cliente } = await supabase
    .from("clients")
    .select("nombre, email, documento")
    .eq("id", clientId)
    .single();

  // Cada prenda se procesa como una venta independiente (su propio pago,
  // descuento de stock y e-ticket): el único cambio frente a comprar una
  // por una es que Mercado Pago las cobra juntas en un solo pago. El
  // mp_payment_id solo se guarda en el primer pago (la columna es única).
  for (const [index, item] of items.entries()) {
    const { data: pagoInsertado, error: insertPaymentError } = await supabase
      .from("payments")
      .insert({
        product_id: item.product_id,
        client_id: clientId,
        medio: "mercado_pago",
        tipo: "venta",
        monto: item.precio_venta,
        mp_payment_id: index === 0 ? String(payment.id) : null,
      })
      .select("id")
      .single();

    if (insertPaymentError || !pagoInsertado) {
      console.error("No se pudo registrar el pago de venta (carrito)", insertPaymentError, {
        productId: item.product_id,
      });
      continue;
    }

    const { data: productoActual, error: fetchError } = await supabase
      .from("products")
      .select("id, sku, nombre, categoria, talle, color, estado, stock")
      .eq("id", item.product_id)
      .single();

    if (fetchError || !productoActual) {
      console.error("No se encontró la prenda para descontar stock (venta carrito)", {
        productId: item.product_id,
        fetchError,
      });
      continue;
    }

    if (productoActual.estado !== "disponible" || (productoActual.stock ?? 0) <= 0) {
      console.error(
        "Pago de venta (carrito) aprobado pero la prenda ya no estaba disponible — posible doble venta, revisar manualmente",
        { paymentId: payment.id, productId: item.product_id, clientId }
      );
      continue;
    }

    const stockRestante = (productoActual.stock ?? 1) - 1;

    const { data: actualizado, error: updateError } = await supabase
      .from("products")
      .update({
        stock: stockRestante,
        estado: stockRestante > 0 ? "disponible" : "baja_definitiva",
        disponible: stockRestante > 0,
        visible_web: stockRestante > 0,
      })
      .eq("id", item.product_id)
      .eq("stock", productoActual.stock)
      .select("id, sku, nombre, categoria, talle, color");

    if (updateError || !actualizado || actualizado.length === 0) {
      console.error(
        "Pago de venta (carrito) aprobado pero el stock cambió antes de poder descontarlo — posible doble venta, revisar manualmente",
        { paymentId: payment.id, productId: item.product_id, clientId, updateError }
      );
      continue;
    }

    const producto = actualizado[0];
    const resultado = await facturarYEnviar({
      cliente: { nombre: cliente?.nombre ?? "Clienta", documento: cliente?.documento ?? null },
      clienteEmail: cliente?.email ?? null,
      medioPago: "mercado_pago",
      codigoProducto: producto.sku ?? "VENTA",
      descripcion: `Venta — ${producto.nombre ?? "prenda"}`,
      total: item.precio_venta,
    });

    await supabase
      .from("payments")
      .update({
        eticket_generado: resultado.eticket_generado,
        eticket_url: resultado.eticket_url,
        eticket_numero: resultado.eticket_numero,
      })
      .eq("id", pagoInsertado.id);

    const avisoVenta = await enviarAvisoVenta({
      sku: producto.sku,
      nombre: producto.nombre,
      talle: producto.talle,
      color: producto.color,
      monto: item.precio_venta,
      medioPago: "Mercado Pago",
      clienteNombre: cliente?.nombre ?? "Clienta",
      stockRestante,
    });
    if (!avisoVenta.ok) {
      console.error("No se pudo mandar el aviso interno de venta (carrito)", avisoVenta.reason, {
        paymentId: payment.id,
        productId: item.product_id,
      });
    }
  }
}

export async function POST(req: Request) {
  const url = new URL(req.url);
  let type: string | null = url.searchParams.get("type") ?? url.searchParams.get("topic");
  let paymentId: string | null = null;

  try {
    const body = await req.json();
    type = body?.type ?? (body?.action ? String(body.action).split(".")[0] : null) ?? type;
    paymentId = body?.data?.id ? String(body.data.id) : null;
  } catch {
    // Mercado Pago también puede notificar por query params, sin body JSON.
  }

  if (!paymentId) {
    paymentId = url.searchParams.get("data.id") ?? url.searchParams.get("id");
  }

  if (type !== "payment" || !paymentId) {
    return NextResponse.json({ received: true });
  }

  try {
    const payment = await new Payment(getMercadoPagoConfig()).get({ id: paymentId });

    if (payment.status !== "approved") {
      return NextResponse.json({ received: true });
    }

    const supabase = getSupabaseServiceClient();

    // Idempotencia: Mercado Pago puede reenviar la misma notificación varias
    // veces. Si ya procesamos este pago, no volvemos a crear nada.
    const { data: pagoExistente } = await supabase
      .from("payments")
      .select("id")
      .eq("mp_payment_id", String(payment.id))
      .maybeSingle();

    if (pagoExistente) {
      return NextResponse.json({ received: true });
    }

    const metadata = (payment.metadata ?? {}) as Record<string, unknown>;

    if (metadata.tipo === "venta") {
      await procesarPagoVenta(supabase, payment, metadata);
    } else if (metadata.tipo === "venta_multiple") {
      await procesarPagoVentaMultiple(supabase, payment, metadata);
    } else if (metadata.tipo === "saldo") {
      await procesarPagoSaldo(supabase, payment, metadata);
    } else if (metadata.tipo === "alquiler_multiple") {
      await procesarPagoAlquilerMultiple(supabase, payment, metadata);
    } else {
      await procesarPagoAlquiler(supabase, payment, metadata);
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("Error procesando webhook de Mercado Pago", err);
    return NextResponse.json({ error: "Error procesando el pago" }, { status: 500 });
  }
}
