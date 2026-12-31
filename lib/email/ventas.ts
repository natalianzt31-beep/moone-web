import "server-only";
import { enviarEmail } from "@/lib/email/resend";
import { BUSINESS } from "@/lib/site";
import { currencyFormatter } from "@/lib/site-config";
import { getSupabaseServiceClient } from "@/lib/supabase/serviceClient";
import { fotoProductoHtml } from "@/lib/email/fotoProducto";

function escapeHtml(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function filaHtml(etiqueta: string, valor: string): string {
  if (!valor) return "";
  return `
    <tr>
      <td style="padding: 8px 0; color:#A49587; font-size: 13px; vertical-align: top; white-space:nowrap;">${etiqueta}</td>
      <td style="padding: 8px 0 8px 16px; color:#171513; font-size: 14px;">${escapeHtml(valor)}</td>
    </tr>`;
}

/**
 * Aviso interno a contacto@moone.com.uy cada vez que se confirma una venta
 * definitiva (pago aprobado por Mercado Pago o confirmado a mano desde
 * Reportes). stockRestante indica cuánto queda de esa prenda/talle después
 * de esta venta: si es 0, ya se sacó de la web; si es mayor, sigue
 * publicada con el stock actualizado.
 */
export async function enviarAvisoVenta(params: {
  sku: string;
  nombre: string;
  talle: string | null;
  color: string | null;
  monto: number;
  medioPago: string;
  clienteNombre: string;
  stockRestante: number;
}): Promise<{ ok: true } | { ok: false; reason: string }> {
  const detalle = [params.talle, params.color].filter(Boolean).join(" · ");

  // La foto se busca acá por SKU para no tener que pasarla desde cada lugar
  // que confirma una venta (webhook de Mercado Pago, backoffice).
  const { data: producto } = await getSupabaseServiceClient()
    .from("products")
    .select("nombre, fotos, foto_url")
    .eq("sku", params.sku)
    .maybeSingle();

  const filas = [
    filaHtml("Prenda", params.nombre),
    filaHtml("SKU", params.sku),
    filaHtml("Talle / color", detalle),
    filaHtml("Precio", currencyFormatter.format(params.monto)),
    filaHtml("Medio de pago", params.medioPago),
    filaHtml("Clienta", params.clienteNombre),
    filaHtml("Stock restante", String(params.stockRestante)),
  ].join("");

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 480px;">
      <h1 style="font-family: Georgia, serif; color:#171513; font-size: 20px; font-weight: 500; margin: 0 0 4px;">
        Se vendió — ${params.stockRestante > 0 ? "sigue en stock" : "sin stock, se sacó de la web"}
      </h1>
      <p style="color:#A49587; font-size: 13px; margin: 0 0 20px;">
        Venta definitiva confirmada.
      </p>
      ${fotoProductoHtml(producto)}
      <table width="100%" cellpadding="0" cellspacing="0">${filas}</table>
    </div>
  `.trim();

  return enviarEmail({
    to: BUSINESS.email,
    subject: `Se vendió — ${params.nombre}`,
    html,
  });
}

/**
 * Aviso interno a contacto@moone.com.uy cuando una clienta elige pagar una
 * venta por transferencia bancaria en vez de Mercado Pago. La prenda ya
 * quedó reservada; falta confirmar el pago desde /admin/ventas-pendientes
 * cuando se vea la transferencia acreditada.
 */
export async function enviarAvisoTransferenciaPendiente(params: {
  sku: string;
  nombre: string;
  talle: string | null;
  color: string | null;
  monto: number;
  clienteNombre: string;
  clienteEmail: string | null;
}): Promise<{ ok: true } | { ok: false; reason: string }> {
  const detalle = [params.talle, params.color].filter(Boolean).join(" · ");

  const { data: producto } = await getSupabaseServiceClient()
    .from("products")
    .select("nombre, fotos, foto_url")
    .eq("sku", params.sku)
    .maybeSingle();

  const filas = [
    filaHtml("Prenda", params.nombre),
    filaHtml("SKU", params.sku),
    filaHtml("Talle / color", detalle),
    filaHtml("Precio", currencyFormatter.format(params.monto)),
    filaHtml("Clienta", params.clienteNombre),
    filaHtml("Mail", params.clienteEmail ?? ""),
  ].join("");

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 480px;">
      <h1 style="font-family: Georgia, serif; color:#171513; font-size: 20px; font-weight: 500; margin: 0 0 4px;">
        Pedido pendiente de transferencia
      </h1>
      <p style="color:#A49587; font-size: 13px; margin: 0 0 20px;">
        La prenda quedó reservada. Confirmá el pago desde /admin/ventas-pendientes cuando veas la transferencia acreditada.
      </p>
      ${fotoProductoHtml(producto)}
      <table width="100%" cellpadding="0" cellspacing="0">${filas}</table>
    </div>
  `.trim();

  return enviarEmail({
    to: BUSINESS.email,
    subject: `Pendiente de transferencia — ${params.nombre}`,
    html,
  });
}
