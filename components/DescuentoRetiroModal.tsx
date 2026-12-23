"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

// Solo en las páginas donde se navega venta definitiva (Séfora y En
// Venta) — ahí es donde el 10% OFF por retiro en el local aplica.
const RUTAS_VENTA = ["/sefora-lenceria", "/coleccion/en-venta"];
const DEMORA_MS = 20000;
const STORAGE_KEY = "popup-10-retiro-cerrado";

/**
 * Popup que invita, a los 20 segundos de navegar la venta de Séfora/En
 * Venta, a comprar online y retirar en el local con 10% OFF — la misma
 * idea que el popup de descuento de seforalenceria.com, pero para
 * nuestra propia política de envío/retiro (ver /faq).
 */
export function DescuentoRetiroModal() {
  const pathname = usePathname();
  const [mostrar, setMostrar] = useState(false);

  const enRutaDeVenta = RUTAS_VENTA.some((ruta) => pathname.startsWith(ruta));

  useEffect(() => {
    if (!enRutaDeVenta) return;
    try {
      if (window.sessionStorage.getItem(STORAGE_KEY) === "1") return;
    } catch {
      // sessionStorage no disponible, seguimos igual (se vuelve a mostrar)
    }
    const id = setTimeout(() => setMostrar(true), DEMORA_MS);
    return () => clearTimeout(id);
  }, [enRutaDeVenta]);

  function cerrar() {
    setMostrar(false);
    try {
      window.sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // no es crítico
    }
  }

  if (!mostrar) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-negro/60 p-4"
      onClick={cerrar}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex w-full max-w-sm flex-col items-center rounded-[3px] bg-negro p-6 text-center text-blanco sm:p-8"
      >
        <button
          type="button"
          onClick={cerrar}
          aria-label="Cerrar"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center text-arena transition-colors hover:text-blanco"
        >
          ✕
        </button>

        <p className="text-xs font-medium uppercase tracking-[0.25em] text-arena">
          Séfora Lencería
        </p>
        <h2 className="mt-2 text-3xl font-normal tracking-tight text-blanco">10% OFF</h2>
        <p className="mt-3 text-sm leading-6 text-arena">
          Comprá online y retirá tu pedido en nuestro local de Punta Carretas:
          te hacemos un 10% de descuento, sin mínimo de compra.
        </p>

        <Link
          href="/sefora-lenceria"
          onClick={cerrar}
          className="mt-6 flex min-h-11 w-full items-center justify-center rounded-[3px] bg-blanco px-6 text-sm font-medium text-negro transition-colors hover:bg-arena"
        >
          Ver colección
        </Link>
      </div>
    </div>
  );
}
