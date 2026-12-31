"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth/AuthProvider";
import { currencyFormatter } from "@/lib/site-config";
import { addToCart } from "@/lib/supabase/account";
import { notifyCartUpdated } from "@/lib/cartEvents";
import { crearPreferenciaReserva } from "@/lib/mercadopago-client";
import { compararTalles } from "@/lib/talles";
import { bookingEnabled, checkoutEnabled } from "@/lib/features";
import { addToGuestCart } from "@/lib/guestCart";
import { AgregadoAlCarritoModal } from "@/components/AgregadoAlCarritoModal";
import { DisponibilidadCalendar } from "@/components/DisponibilidadCalendar";
import { ProductImageCarousel } from "@/components/ProductImageCarousel";
import {
  guardarPedidoPendiente,
  leerPedidoPendiente,
  limpiarPedidoPendiente,
} from "@/lib/pendingCartItem";
import { imageBoxAspectClass, imageDisplayMode, type ImageVariant } from "@/lib/productImage";
import { productHref } from "@/lib/productLink";
import type { Product } from "@/lib/supabase/types";

function nombreSinTalle(nombre: string) {
  return nombre.replace(/\s*talle\s*\S+\s*$/i, "").trim();
}

export function GroupedProductCard({
  variantes,
  tipo,
  variant = "ficha",
  preload = false,
  onFechasChange,
  onAgregadoAlCarrito,
}: {
  variantes: Product[];
  tipo: "alquiler" | "venta";
  variant?: ImageVariant;
  /** Para las primeras cards visibles sin scroll (candidatas a LCP). */
  preload?: boolean;
  /** Avisa las fechas elegidas en el calendario (para "Completá tu look"). */
  onFechasChange?: (fechas: { retiro: string; devolucion: string } | null) => void;
  /** Avisa que la prenda se agregó al carrito. */
  onAgregadoAlCarrito?: () => void;
}) {
  const ordenadas = useMemo(
    () => [...variantes].sort((a, b) => compararTalles(a.talle, b.talle)),
    [variantes]
  );

  const primero = ordenadas[0];
  const nombreBase = nombreSinTalle(primero.nombre);

  // Puede haber más de una unidad del mismo talle (ej. 2 unidades de S):
  // el selector muestra un talle una sola vez, y al elegirlo se resuelve
  // a una unidad disponible de ese talle.
  const tallesUnicos = useMemo(
    () => Array.from(new Set(ordenadas.map((p) => p.talle))),
    [ordenadas]
  );

  const [talleSeleccionado, setTalleSeleccionado] = useState(primero.talle);
  const producto =
    ordenadas.find((p) => p.talle === talleSeleccionado && p.estado === "disponible") ??
    ordenadas.find((p) => p.talle === talleSeleccionado) ??
    primero;

  const { user, client, loading: authLoading } = useAuth();
  const pathname = usePathname();
  const [cartState, setCartState] = useState<"idle" | "adding" | "added" | "error">("idle");
  const [mostrarAgregado, setMostrarAgregado] = useState(false);
  const [mostrarReserva, setMostrarReserva] = useState(false);
  const [fechaRetiro, setFechaRetiro] = useState<string | null>(null);
  const [fechaDevolucion, setFechaDevolucion] = useState<string | null>(null);
  const [payingMp, setPayingMp] = useState(false);
  const [mpError, setMpError] = useState<string | null>(null);
  const [descExpanded, setDescExpanded] = useState(false);
  const [tipoPago, setTipoPago] = useState<"senia" | "total">("senia");

  const loginHref = `/mi-cuenta/login?returnTo=${encodeURIComponent(pathname)}`;

  function guardarPendienteYSeguir() {
    guardarPedidoPendiente({
      productId: producto.id,
      talle: producto.talle ?? null,
      tipo,
      url: pathname,
    });
  }

  useEffect(() => {
    if (authLoading || !client) return;
    const pendiente = leerPedidoPendiente();
    if (!pendiente) return;
    const match = ordenadas.find((p) => p.id === pendiente.productId);
    if (!match) return;
    limpiarPedidoPendiente();
    addToCart(client.id, match.id, tipo)
      .then(() => {
        setTalleSeleccionado(match.talle);
        setCartState("added");
        notifyCartUpdated();
        onAgregadoAlCarrito?.();
      })
      .catch(() => {
        setTalleSeleccionado(match.talle);
        setCartState("error");
      });
  }, [authLoading, client, ordenadas, tipo, onAgregadoAlCarrito]);

  const precio = tipo === "venta" ? producto.precio_venta : producto.precio_alquiler;
  const enOferta =
    tipo === "venta" &&
    producto.precio_venta_original != null &&
    producto.precio_venta_original > (precio ?? 0);
  const cta =
    tipo === "venta"
      ? "Comprar"
      : tipoPago === "total"
        ? "Reservar y pagar el total"
        : "Reservar y pagar seña";
  // Con reservas/compra desactivadas (ver lib/features.ts), la ficha muestra
  // el producto pero sin ninguna acción de reservar/comprar/pagar/carrito.
  const habilitado = tipo === "venta" ? checkoutEnabled : bookingEnabled;
  const fotos =
    producto.fotos && producto.fotos.length > 0
      ? producto.fotos
      : producto.foto_url
        ? [producto.foto_url]
        : [];
  // La venta definitiva no tiene calendario de retiro/devolución: se compra directo.
  const fechaElegida = tipo === "venta" || Boolean(fechaRetiro);

  async function handleAddToCart() {
    // La venta no exige login: sin cuenta, el carrito se guarda localmente
    // hasta que se identifique con PIN al pagar (ver /carrito).
    if (!client) {
      if (tipo !== "venta") return;
      setCartState("adding");
      addToGuestCart(producto.id);
      setCartState("added");
      setMostrarAgregado(true);
      onAgregadoAlCarrito?.();
      return;
    }
    setCartState("adding");
    try {
      await addToCart(client.id, producto.id, tipo);
      setCartState("added");
      setMostrarAgregado(true);
      notifyCartUpdated();
      onAgregadoAlCarrito?.();
    } catch {
      setCartState("error");
    }
  }

  async function handleReservarYPagar() {
    if (!fechaRetiro || !fechaDevolucion) return;
    setMpError(null);
    setPayingMp(true);
    try {
      const initPoint = await crearPreferenciaReserva({
        productId: producto.id,
        fechaRetiro,
        fechaDevolucion,
        tipoPago,
      });
      window.location.href = initPoint;
    } catch (err) {
      setMpError(err instanceof Error ? err.message : "Error desconocido");
      setPayingMp(false);
    }
  }

  const ultimaUnidad =
    tipo === "venta" && producto.stock != null && producto.stock > 0 && producto.stock <= 2;

  const fit = imageDisplayMode(producto.categoria, variant);
  const boxClass =
    fit === "natural"
      ? "relative w-full overflow-hidden rounded-[3px] border border-arena bg-blanco"
      : `relative ${imageBoxAspectClass(producto.categoria)} overflow-hidden rounded-[3px] border border-arena bg-blanco`;
  const sizes =
    variant === "grid"
      ? "(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
      : "(min-width: 640px) 384px, 100vw";

  const preview = (
    <>
      <div className={boxClass}>
        <ProductImageCarousel
          key={producto.id}
          fotos={fotos}
          alt={nombreBase}
          fit={fit}
          sizes={sizes}
          preload={preload}
        />
        {tipo === "venta" && producto.condicion && !ultimaUnidad && (
          <span className="absolute left-2 top-2 z-10 rounded-[3px] bg-negro px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-blanco">
            {producto.condicion === "nuevo" ? "Nuevo" : "Usado"}
          </span>
        )}
        {ultimaUnidad && (
          <span className="absolute right-2 top-2 z-10 rounded-[3px] bg-chocolate px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-blanco">
            {producto.stock === 1 ? "Última unidad" : `Últimas ${producto.stock} unidades`}
          </span>
        )}
        {producto.marca === "Victoria Vidarte" && (
          <span className="absolute bottom-2 right-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-blanco/90 shadow-sm ring-1 ring-arena">
            <Image
              src="/logo-victoria-vidarte.png"
              alt="Victoria Vidarte"
              width={28}
              height={28}
              className="h-7 w-7 object-contain"
            />
          </span>
        )}
      </div>

      <div className="flex flex-col gap-0.5">
        <span className="line-clamp-2 min-h-[2.5rem] text-sm font-medium text-negro">
          {nombreBase}
        </span>
        <span className="text-xs text-taupe">SKU: {producto.sku}</span>
        {producto.color && <span className="text-xs text-taupe">{producto.color}</span>}
        {producto.marca === "Victoria Vidarte" && (
          <span className="text-xs text-taupe">
            Victoria Vidarte{producto.coleccion ? ` · Modelo ${producto.coleccion}` : ""}
          </span>
        )}
        {producto.descripcion_web && (
          <div className="text-xs text-taupe">
            <p className={descExpanded ? "" : "line-clamp-2"}>{producto.descripcion_web}</p>
            {variant !== "grid" && (
              <button
                type="button"
                onClick={() => setDescExpanded((v) => !v)}
                className="mt-0.5 font-medium text-chocolate hover:underline"
              >
                {descExpanded ? "Ver menos" : "Ver más"}
              </button>
            )}
          </div>
        )}
      </div>
    </>
  );

  return (
    <div className="flex h-full flex-col gap-3">
      {variant === "grid" ? (
        <Link href={productHref(producto)} className="contents">
          {preview}
        </Link>
      ) : (
        preview
      )}

      <div className="mt-auto flex flex-col gap-3">
        {enOferta ? (
          <div className="flex flex-col gap-0.5">
            <span className="w-fit rounded-[3px] bg-chocolate px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-blanco">
              Descuento fiestas
            </span>
            <span className="flex items-baseline gap-2">
              <span className="text-xs text-taupe line-through">
                {currencyFormatter.format(producto.precio_venta_original!)}
              </span>
              <span className="text-sm font-medium text-negro">
                {currencyFormatter.format(precio!)}
              </span>
            </span>
          </div>
        ) : (
          <span className="text-sm text-negro">
            {precio != null ? currencyFormatter.format(precio) : "Consultar"}
          </span>
        )}

        <label className="flex flex-col gap-1 text-xs uppercase tracking-wider text-taupe">
          Talle
          <select
            value={talleSeleccionado ?? ""}
            onChange={(e) => {
              setTalleSeleccionado(e.target.value);
              setCartState("idle");
              setFechaRetiro(null);
              setFechaDevolucion(null);
            }}
            className="min-h-11 rounded-[3px] border border-taupe bg-blanco px-3 text-sm normal-case tracking-normal text-negro focus:border-negro focus:outline-none"
          >
            {tallesUnicos.map((talle) => (
              <option key={talle} value={talle ?? ""}>
                {talle}
              </option>
            ))}
          </select>
        </label>

        {tipo === "alquiler" && (variant !== "grid" || mostrarReserva) && (
          <DisponibilidadCalendar
            key={producto.id}
            productId={producto.id}
            onSelect={(retiro, devolucion) => {
              setFechaRetiro(retiro);
              setFechaDevolucion(devolucion);
              onFechasChange?.(retiro && devolucion ? { retiro, devolucion } : null);
            }}
          />
        )}

        {habilitado && (
          <>
            {tipo === "venta" ? (
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={cartState === "adding" || cartState === "added"}
                className="flex min-h-11 items-center justify-center rounded-[3px] bg-negro px-4 text-center text-xs font-medium uppercase tracking-wider text-blanco transition-colors hover:bg-chocolate disabled:opacity-60"
              >
                {cartState === "adding" && "Agregando..."}
                {cartState === "added" && "En tu carrito ✓"}
                {cartState === "error" && "Error, probá de nuevo"}
                {cartState === "idle" && "Agregar al carrito"}
              </button>
            ) : !authLoading && !user ? (
              <Link
                href={loginHref}
                onClick={guardarPendienteYSeguir}
                className="flex min-h-11 items-center justify-center rounded-[3px] bg-negro px-4 text-center text-xs font-medium uppercase tracking-wider text-blanco transition-colors hover:bg-chocolate"
              >
                Iniciá sesión para reservar
              </Link>
            ) : !authLoading && tipo === "alquiler" && !mostrarReserva ? (
              <button
                type="button"
                onClick={() => setMostrarReserva(true)}
                className="flex min-h-11 items-center justify-center rounded-[3px] bg-negro px-4 text-center text-xs font-medium uppercase tracking-wider text-blanco transition-colors hover:bg-chocolate"
              >
                Reservar
              </button>
            ) : (
              <>
                {habilitado && (
                  <>
                    {tipo === "alquiler" && (
                      <div className="flex gap-4 text-xs text-negro">
                        <label className="flex items-center gap-1.5">
                          <input
                            type="radio"
                            checked={tipoPago === "senia"}
                            onChange={() => setTipoPago("senia")}
                          />
                          Seña (50%)
                        </label>
                        <label className="flex items-center gap-1.5">
                          <input
                            type="radio"
                            checked={tipoPago === "total"}
                            onChange={() => setTipoPago("total")}
                          />
                          Total (100%)
                        </label>
                      </div>
                    )}
                    {fechaElegida ? (
                      <button
                        type="button"
                        onClick={handleReservarYPagar}
                        disabled={payingMp}
                        className="flex min-h-11 items-center justify-center rounded-[3px] bg-negro px-4 text-center text-xs font-medium uppercase tracking-wider text-blanco transition-colors hover:bg-chocolate disabled:opacity-60"
                      >
                        {payingMp ? "Redirigiendo a Mercado Pago..." : cta}
                      </button>
                    ) : (
                      <span className="flex min-h-11 cursor-not-allowed items-center justify-center rounded-[3px] bg-negro px-4 text-center text-xs font-medium uppercase tracking-wider text-blanco opacity-40">
                        {cta}
                      </span>
                    )}
                    {mpError && <p className="text-xs text-chocolate">{mpError}</p>}

                    {!authLoading && user && (
                      <button
                        type="button"
                        onClick={handleAddToCart}
                        disabled={!fechaElegida || !client || cartState === "adding" || cartState === "added"}
                        className="flex min-h-11 items-center justify-center rounded-[3px] border border-negro px-4 text-center text-xs font-medium uppercase tracking-wider text-negro transition-colors hover:border-chocolate hover:text-chocolate disabled:opacity-60"
                      >
                        {cartState === "adding" && "Agregando..."}
                        {cartState === "added" && "En tu carrito ✓"}
                        {cartState === "error" && "Error, probá de nuevo"}
                        {cartState === "idle" && "Agregar al carrito"}
                      </button>
                    )}
                  </>
                )}
              </>
            )}

            {tipo === "alquiler" && !authLoading && !user && (
              <Link
                href={loginHref}
                onClick={guardarPendienteYSeguir}
                className="flex min-h-11 items-center justify-center text-center text-xs text-taupe transition-colors hover:text-chocolate"
              >
                Iniciá sesión para agregar al carrito
              </Link>
            )}
          </>
        )}
      </div>

      {mostrarAgregado && (
        <AgregadoAlCarritoModal
          product={producto}
          cartHref={client ? "/mi-cuenta/carrito" : "/carrito"}
          onSeguirNavegando={() => setMostrarAgregado(false)}
        />
      )}
    </div>
  );
}
