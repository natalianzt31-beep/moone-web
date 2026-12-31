"use client";

import { useState, type FormEvent } from "react";
import { useAuth } from "@/lib/auth/AuthProvider";
import { getSupabaseClient } from "@/lib/supabase/client";
import { ensureClientRow, updateClientDatos } from "@/lib/supabase/account";
import { enviarCodigoAcceso, verificarCodigoAcceso } from "@/lib/otp-client";
import { crearPreferenciaVenta } from "@/lib/mercadopago-client";
import { crearPedidoTransferenciaVenta } from "@/lib/pago-local-client";
import { currencyFormatter, DATOS_TRANSFERENCIA, WHATSAPP_URL } from "@/lib/site-config";
import type { Product } from "@/lib/supabase/types";

const inputClass =
  "min-h-11 rounded-[3px] border border-taupe bg-blanco px-3 py-2 text-sm text-negro focus:border-negro focus:outline-none";

type Paso = "identificacion" | "codigo" | "pago" | "transferencia-ok";

export function CheckoutVentaModal({
  product,
  onClose,
}: {
  product: Product;
  onClose: () => void;
}) {
  const { client, refreshClient } = useAuth();
  const [paso, setPaso] = useState<Paso>(client ? "pago" : "identificacion");
  const [nombre, setNombre] = useState(client?.nombre ?? "");
  const [documento, setDocumento] = useState(client?.documento ?? "");
  const [email, setEmail] = useState(client?.email ?? "");
  const [celular, setCelular] = useState(client?.celular ?? "");
  const [codigo, setCodigo] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const precio = product.precio_venta;

  async function handleEnviarCodigo(e: FormEvent) {
    e.preventDefault();
    if (!nombre.trim() || !documento.trim() || !email.trim() || !celular.trim()) {
      setError("Completá nombre y apellido, documento, mail y celular para continuar.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await enviarCodigoAcceso(email.trim(), { nombre: nombre.trim(), celular: celular.trim() });
      setPaso("codigo");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo enviar el código.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerificarCodigo(e: FormEvent) {
    e.preventDefault();
    if (!codigo.trim()) return;
    setLoading(true);
    setError(null);
    try {
      await verificarCodigoAcceso(email.trim(), codigo.trim());
      const { data } = await getSupabaseClient().auth.getUser();
      if (!data.user) throw new Error("No se pudo verificar la sesión.");
      const clientRow = await ensureClientRow(data.user);
      await updateClientDatos(clientRow.id, {
        nombre: nombre.trim(),
        celular: celular.trim(),
        documento: documento.trim(),
      });
      await refreshClient();
      setPaso("pago");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Código incorrecto o vencido.";
      setError(
        message.includes("duplicate") || message.includes("clients_celular_key")
          ? "Ya existe una cuenta con ese celular. Iniciá sesión con ese mail o usá otro celular."
          : message
      );
    } finally {
      setLoading(false);
    }
  }

  async function handlePagarMercadoPago() {
    setLoading(true);
    setError(null);
    try {
      const initPoint = await crearPreferenciaVenta({ productId: product.id });
      window.location.href = initPoint;
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo iniciar el pago.");
      setLoading(false);
    }
  }

  async function handlePagarTransferencia() {
    setLoading(true);
    setError(null);
    try {
      await crearPedidoTransferenciaVenta({ productId: product.id });
      setPaso("transferencia-ok");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo registrar el pedido.");
    } finally {
      setLoading(false);
    }
  }

  const mensajeWhatsapp = encodeURIComponent(
    `Hola! Te hice una transferencia por ${product.nombre}${product.talle ? ` (talle ${product.talle})` : ""}, te paso el comprobante.`
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-negro/60 p-4">
      <div className="flex max-h-[90vh] w-full max-w-md flex-col overflow-y-auto rounded-[3px] bg-blanco p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-lg font-normal tracking-tight text-negro sm:text-xl">
            {paso === "transferencia-ok" ? "Pedido registrado" : "Comprar"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-8 w-8 shrink-0 items-center justify-center text-taupe transition-colors hover:text-chocolate"
          >
            ✕
          </button>
        </div>

        <div className="mt-2 text-sm text-taupe">
          {product.nombre}
          {product.talle && ` · Talle ${product.talle}`}
          {precio != null && ` · ${currencyFormatter.format(precio)}`}
        </div>

        {paso === "identificacion" && (
          <form onSubmit={handleEnviarCodigo} className="mt-6 flex flex-col gap-4">
            <p className="text-sm text-chocolate">
              Para comprar necesitamos estos datos. Te mandamos un código al mail para
              confirmar — no hace falta crear una contraseña.
            </p>
            <label className="flex flex-col gap-1 text-sm text-negro">
              Nombre y apellido
              <input
                type="text"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                className={inputClass}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm text-negro">
              Documento
              <input
                type="text"
                required
                value={documento}
                onChange={(e) => setDocumento(e.target.value)}
                className={inputClass}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm text-negro">
              Mail
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm text-negro">
              Celular
              <input
                type="tel"
                required
                value={celular}
                onChange={(e) => setCelular(e.target.value)}
                placeholder="093 787 376"
                className={inputClass}
              />
            </label>
            {error && <p className="text-sm text-chocolate">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex min-h-11 items-center justify-center rounded-[3px] bg-negro px-6 text-sm font-medium text-blanco transition-colors hover:bg-chocolate disabled:opacity-60"
            >
              {loading ? "Enviando código..." : "Enviar código al mail"}
            </button>
          </form>
        )}

        {paso === "codigo" && (
          <form onSubmit={handleVerificarCodigo} className="mt-6 flex flex-col gap-4">
            <p className="text-sm text-chocolate">
              Te mandamos un código de 6 dígitos a {email}. Revisá también spam.
            </p>
            <label className="flex flex-col gap-1 text-sm text-negro">
              Código
              <input
                type="text"
                inputMode="numeric"
                required
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
                className={inputClass}
                autoFocus
              />
            </label>
            {error && <p className="text-sm text-chocolate">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex min-h-11 items-center justify-center rounded-[3px] bg-negro px-6 text-sm font-medium text-blanco transition-colors hover:bg-chocolate disabled:opacity-60"
            >
              {loading ? "Verificando..." : "Confirmar código"}
            </button>
            <button
              type="button"
              onClick={() => setPaso("identificacion")}
              className="text-xs text-taupe hover:text-chocolate"
            >
              Cambiar mail
            </button>
          </form>
        )}

        {paso === "pago" && (
          <div className="mt-6 flex flex-col gap-3">
            <p className="text-sm text-chocolate">Elegí cómo pagar:</p>
            <button
              type="button"
              onClick={handlePagarMercadoPago}
              disabled={loading}
              className="flex min-h-11 items-center justify-center rounded-[3px] bg-negro px-4 text-center text-xs font-medium uppercase tracking-wider text-blanco transition-colors hover:bg-chocolate disabled:opacity-60"
            >
              {loading ? "Redirigiendo..." : "Pagar con Mercado Pago"}
            </button>
            <button
              type="button"
              onClick={handlePagarTransferencia}
              disabled={loading}
              className="flex min-h-11 items-center justify-center rounded-[3px] border border-negro px-4 text-center text-xs font-medium uppercase tracking-wider text-negro transition-colors hover:border-chocolate hover:text-chocolate disabled:opacity-60"
            >
              {loading ? "Registrando..." : "Pagar por transferencia bancaria"}
            </button>
            {error && <p className="text-sm text-chocolate">{error}</p>}
          </div>
        )}

        {paso === "transferencia-ok" && (
          <div className="mt-6 flex flex-col gap-3">
            <p className="text-sm text-chocolate">
              Reservamos la prenda. Hacé la transferencia y avisanos por WhatsApp con el
              comprobante para confirmar la compra:
            </p>
            <div className="rounded-[3px] border border-arena bg-crema p-4 text-sm text-negro">
              <p>Banco: {DATOS_TRANSFERENCIA.banco}</p>
              <p>Cuenta (desde BROU): {DATOS_TRANSFERENCIA.cuenta}</p>
              <p>Cuenta (desde otros bancos): {DATOS_TRANSFERENCIA.cuentaOtrosBancos}</p>
              <p>{DATOS_TRANSFERENCIA.tipoCuenta}</p>
              <p>Titular: {DATOS_TRANSFERENCIA.titular}</p>
              {precio != null && <p className="mt-2 font-medium">Monto: {currencyFormatter.format(precio)}</p>}
            </div>
            <a
              href={`${WHATSAPP_URL}?text=${mensajeWhatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 items-center justify-center rounded-[3px] bg-negro px-4 text-center text-xs font-medium uppercase tracking-wider text-blanco transition-colors hover:bg-chocolate"
            >
              Avisar por WhatsApp
            </a>
            <button
              type="button"
              onClick={onClose}
              className="text-xs text-taupe hover:text-chocolate"
            >
              Cerrar
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
