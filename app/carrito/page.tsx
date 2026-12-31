"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Nav } from "@/components/Nav";
import { checkoutEnabled } from "@/lib/features";
import { useAuth } from "@/lib/auth/AuthProvider";
import { getSupabaseClient } from "@/lib/supabase/client";
import { addToCart } from "@/lib/supabase/account";
import { notifyCartUpdated } from "@/lib/cartEvents";
import {
  clearGuestCart,
  getGuestCart,
  GUEST_CART_UPDATED_EVENT,
  removeFromGuestCart,
} from "@/lib/guestCart";
import { IdentificacionGuestModal } from "@/components/IdentificacionGuestModal";
import { EnvioGratisBar } from "@/components/EnvioGratisBar";
import { currencyFormatter } from "@/lib/site-config";
import type { Product } from "@/lib/supabase/types";

function CarritoInvitadaContent() {
  const router = useRouter();
  const [productos, setProductos] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mostrarIdentificacion, setMostrarIdentificacion] = useState(false);
  const [migrando, setMigrando] = useState(false);

  const cargar = useCallback(async () => {
    const ids = getGuestCart();
    if (ids.length === 0) {
      setProductos([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const { data, error } = await getSupabaseClient()
        .from("products")
        .select("*")
        .in("id", ids)
        .returns<Product[]>();
      if (error) throw error;
      // Mantiene el orden en que se agregaron, descarta ids que ya no existen.
      const porId = new Map((data ?? []).map((p) => [p.id, p]));
      setProductos(ids.map((id) => porId.get(id)).filter((p): p is Product => Boolean(p)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargar();
    window.addEventListener(GUEST_CART_UPDATED_EVENT, cargar);
    return () => window.removeEventListener(GUEST_CART_UPDATED_EVENT, cargar);
  }, [cargar]);

  const subtotal = productos.reduce((sum, p) => sum + (p.precio_venta ?? 0), 0);

  async function handleIdentificada(clientId: string) {
    setMigrando(true);
    try {
      for (const p of productos) {
        await addToCart(clientId, p.id, "venta");
      }
      clearGuestCart();
      notifyCartUpdated();
      router.push("/mi-cuenta/carrito");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo pasar el carrito.");
      setMigrando(false);
      setMostrarIdentificacion(false);
    }
  }

  return (
    <section className="mx-auto max-w-4xl px-4 py-10 sm:px-8 sm:py-16">
      <h1 className="text-xl font-normal tracking-tight text-negro sm:text-2xl">Mi carrito</h1>
      <p className="mt-1 text-sm text-chocolate">
        Prendas que guardaste. Te vamos a pedir tus datos recién al finalizar la compra.
      </p>

      {loading && <p className="mt-8 text-sm text-taupe">Cargando carrito...</p>}
      {!loading && error && <p className="mt-8 text-sm text-chocolate">Error: {error}</p>}

      {!loading && !error && productos.length === 0 && (
        <p className="mt-8 text-sm text-taupe">
          Tu carrito está vacío. Mirá la{" "}
          <Link href="/coleccion" className="text-negro hover:text-chocolate">
            Colección
          </Link>
          .
        </p>
      )}

      {!loading && !error && productos.length > 0 && (
        <div className="mt-8 flex flex-col gap-4">
          <EnvioGratisBar subtotalVenta={subtotal} />

          {productos.map((p) => {
            const foto = p.fotos?.[0] ?? p.foto_url ?? null;
            return (
              <div
                key={p.id}
                className="flex flex-col gap-4 rounded-[3px] border border-arena bg-blanco p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6"
              >
                <div className="flex items-center gap-4">
                  <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-[3px] border border-arena bg-crema">
                    {foto && (
                      <Image src={foto} alt={p.nombre} fill sizes="64px" className="object-contain" />
                    )}
                  </div>
                  <div>
                    <p className="text-base font-medium text-negro">{p.nombre}</p>
                    <p className="mt-1 text-sm text-taupe">
                      {[p.talle, p.color].filter(Boolean).join(" · ")}
                      {p.precio_venta != null && ` · ${currencyFormatter.format(p.precio_venta)}`}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeFromGuestCart(p.id)}
                  className="flex min-h-11 items-center justify-center rounded-[3px] border border-arena px-4 text-center text-xs font-medium uppercase tracking-wider text-chocolate transition-colors hover:border-chocolate sm:flex-none"
                >
                  Eliminar
                </button>
              </div>
            );
          })}

          <div className="mt-2 flex justify-between border-t border-arena pt-4 text-sm font-medium">
            <span className="text-negro">Subtotal</span>
            <span className="text-negro">{currencyFormatter.format(subtotal)}</span>
          </div>

          <button
            type="button"
            onClick={() => setMostrarIdentificacion(true)}
            disabled={migrando}
            className="mt-2 flex min-h-11 items-center justify-center rounded-[3px] bg-negro px-6 text-sm font-medium text-blanco transition-colors hover:bg-chocolate disabled:opacity-60"
          >
            {migrando ? "Preparando tu compra..." : "Finalizar compra"}
          </button>
        </div>
      )}

      {mostrarIdentificacion && (
        <IdentificacionGuestModal
          onIdentificada={handleIdentificada}
          onClose={() => setMostrarIdentificacion(false)}
        />
      )}
    </section>
  );
}

export default function CarritoInvitadaPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      router.replace("/mi-cuenta/carrito");
    }
  }, [loading, user, router]);

  if (!checkoutEnabled) {
    return null;
  }

  return (
    <div className="flex flex-1 flex-col bg-marfil">
      <Nav />
      <main className="flex-1">
        {loading || user ? (
          <p className="mx-auto max-w-6xl px-4 py-16 text-sm text-taupe sm:px-8">Cargando...</p>
        ) : (
          <CarritoInvitadaContent />
        )}
      </main>
    </div>
  );
}
