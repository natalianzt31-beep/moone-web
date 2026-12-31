"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/lib/supabase/types";

/**
 * Confirmación clásica de ecommerce al agregar algo al carrito: ofrece
 * terminar la compra o seguir navegando. El carrito ya quedó guardado (en
 * cart_items si hay cuenta, o localStorage si es invitada — ver
 * lib/guestCart.ts), así que "seguir navegando" no pierde nada.
 */
export function AgregadoAlCarritoModal({
  product,
  cartHref,
  onSeguirNavegando,
}: {
  product: Product;
  cartHref: string;
  onSeguirNavegando: () => void;
}) {
  const foto = product.fotos?.[0] ?? product.foto_url ?? null;

  // Bloquea el scroll del listado de fondo mientras el modal está abierto y
  // restaura exactamente la posición original al cerrarlo (clave en mobile,
  // donde insertar un overlay fijo puede mover el scroll).
  useEffect(() => {
    const scrollY = window.scrollY;
    const { style } = document.body;
    const prevPosition = style.position;
    const prevTop = style.top;
    const prevWidth = style.width;
    style.position = "fixed";
    style.top = `-${scrollY}px`;
    style.width = "100%";
    return () => {
      style.position = prevPosition;
      style.top = prevTop;
      style.width = prevWidth;
      window.scrollTo(0, scrollY);
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-negro/60 p-4">
      <div className="flex w-full max-w-sm flex-col gap-4 rounded-[3px] bg-blanco p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="relative h-14 w-14 flex-shrink-0 overflow-hidden rounded-[3px] border border-arena bg-crema">
            {foto && (
              <Image src={foto} alt={product.nombre} fill sizes="56px" className="object-contain" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-negro">Se agregó al carrito ✓</p>
            <p className="truncate text-xs text-taupe">{product.nombre}</p>
          </div>
        </div>

        <Link
          href={cartHref}
          className="flex min-h-11 items-center justify-center rounded-[3px] bg-negro px-6 text-sm font-medium text-blanco transition-colors hover:bg-chocolate"
        >
          Terminar la compra
        </Link>
        <button
          type="button"
          onClick={onSeguirNavegando}
          className="flex min-h-11 items-center justify-center rounded-[3px] border border-negro px-6 text-sm font-medium text-negro transition-colors hover:border-chocolate hover:text-chocolate"
        >
          Seguir navegando
        </button>
      </div>
    </div>
  );
}
