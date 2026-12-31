"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { AdminNav } from "@/components/AdminNav";
import { RequireStaff } from "@/components/RequireStaff";
import { ROLES_ADMIN_CAJA } from "@/lib/adminAccess";
import { getSupabaseClient } from "@/lib/supabase/client";
import { currencyFormatter } from "@/lib/site-config";

const inputClass =
  "min-h-11 rounded-[3px] border border-taupe bg-blanco px-3 py-2 text-sm text-negro focus:border-negro focus:outline-none";

const MEDIOS_PAGO = [
  { value: "transferencia", label: "Transferencia" },
  { value: "efectivo", label: "Efectivo" },
  { value: "tarjeta", label: "Tarjeta" },
  { value: "otro", label: "Otro" },
];

type PagoPendiente = {
  id: string;
  monto: number;
  medio: string;
  created_at: string;
  products: {
    sku: string;
    nombre: string;
    talle: string | null;
    color: string | null;
    fotos: string[] | null;
    foto_url: string | null;
  } | null;
  clients: { nombre: string; celular: string | null; email: string | null; documento: string | null } | null;
};

async function getAccessTokenOrThrow(): Promise<string> {
  const { data: sessionData } = await getSupabaseClient().auth.getSession();
  const accessToken = sessionData.session?.access_token;
  if (!accessToken) {
    throw new Error("Tu sesión expiró. Volvé a iniciar sesión e intentá de nuevo.");
  }
  return accessToken;
}

function formatFecha(iso: string): string {
  return new Date(iso).toLocaleString("es-UY", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function Tarjeta({ pago, onResuelto }: { pago: PagoPendiente; onResuelto: (id: string) => void }) {
  const [medio, setMedio] = useState(pago.medio === "pendiente" ? "transferencia" : pago.medio);
  const [saving, setSaving] = useState<"confirmar" | "cancelar" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const p = pago.products;
  const foto = p?.fotos?.[0] ?? p?.foto_url ?? null;

  async function handleConfirmar() {
    setSaving("confirmar");
    setError(null);
    try {
      const accessToken = await getAccessTokenOrThrow();
      const res = await fetch("/api/admin/confirmar-pago-venta", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({ paymentId: pago.id, medioPago: medio }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "No se pudo confirmar el pago.");
      onResuelto(pago.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setSaving(null);
    }
  }

  async function handleCancelar() {
    if (!confirm("¿Liberar esta prenda? El pedido pendiente se va a borrar.")) return;
    setSaving("cancelar");
    setError(null);
    try {
      const accessToken = await getAccessTokenOrThrow();
      const res = await fetch("/api/admin/cancelar-pago-venta", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({ paymentId: pago.id }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "No se pudo liberar la prenda.");
      onResuelto(pago.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setSaving(null);
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-[3px] border border-arena bg-blanco p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div className="flex items-center gap-4">
        <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-[3px] border border-arena bg-crema">
          {foto && <Image src={foto} alt={p?.nombre ?? ""} fill sizes="64px" className="object-contain" />}
        </div>
        <div>
          <p className="text-sm font-medium text-negro">
            {p?.nombre ?? "Prenda"}
            {p?.talle ? ` · ${p.talle}` : ""}
            {p?.color ? ` · ${p.color}` : ""}
          </p>
          <p className="text-xs text-taupe">{p?.sku} · {currencyFormatter.format(pago.monto)}</p>
          <p className="text-xs text-taupe">
            {pago.clients?.nombre ?? "Clienta"}
            {pago.clients?.celular ? ` · ${pago.clients.celular}` : ""}
            {pago.clients?.email ? ` · ${pago.clients.email}` : ""}
            {pago.clients?.documento ? ` · Doc. ${pago.clients.documento}` : ""}
          </p>
          <p className="text-xs text-taupe">Pedido {formatFecha(pago.created_at)}</p>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:items-end">
        <div className="flex gap-2">
          <select
            value={medio}
            onChange={(e) => setMedio(e.target.value)}
            disabled={saving !== null}
            className={`${inputClass} py-1 text-xs`}
          >
            {MEDIOS_PAGO.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleConfirmar}
            disabled={saving !== null}
            className="min-h-9 rounded-[3px] bg-negro px-3 text-xs uppercase tracking-wider text-blanco hover:bg-chocolate disabled:opacity-50"
          >
            {saving === "confirmar" ? "Confirmando..." : "Confirmar pago"}
          </button>
        </div>
        <button
          type="button"
          onClick={handleCancelar}
          disabled={saving !== null}
          className="text-xs text-taupe hover:text-chocolate"
        >
          {saving === "cancelar" ? "Liberando..." : "Liberar prenda (no pagó)"}
        </button>
        {error && <p className="text-xs text-chocolate">{error}</p>}
      </div>
    </div>
  );
}

function VentasPendientesContent() {
  const [pagos, setPagos] = useState<PagoPendiente[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error } = await getSupabaseClient()
        .from("payments")
        .select(
          "id, monto, medio, created_at, products(sku, nombre, talle, color, fotos, foto_url), clients(nombre, celular, email, documento)"
        )
        .eq("tipo", "venta")
        .eq("confirmado", false)
        .order("created_at", { ascending: true });
      if (error) throw error;
      setPagos((data as unknown as PagoPendiente[]) ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  function handleResuelto(id: string) {
    setPagos((prev) => prev.filter((p) => p.id !== id));
  }

  return (
    <section className="mx-auto max-w-4xl px-4 py-10 sm:px-8 sm:py-16">
      <h1 className="text-xl font-normal tracking-tight text-negro sm:text-2xl">
        Ventas pendientes de pago
      </h1>
      <p className="mt-1 text-sm text-chocolate">
        Pedidos de venta pagados por transferencia bancaria (u otro medio fuera de Mercado
        Pago) que todavía no confirmaste. La prenda queda reservada hasta que confirmes o
        liberes el pedido.
      </p>

      {loading && <p className="mt-8 text-sm text-taupe">Cargando...</p>}
      {!loading && error && <p className="mt-8 text-sm text-chocolate">Error: {error}</p>}
      {!loading && !error && pagos.length === 0 && (
        <p className="mt-8 text-sm text-taupe">No hay pagos pendientes.</p>
      )}

      {!loading && !error && pagos.length > 0 && (
        <div className="mt-8 flex flex-col gap-4">
          {pagos.map((pago) => (
            <Tarjeta key={pago.id} pago={pago} onResuelto={handleResuelto} />
          ))}
        </div>
      )}
    </section>
  );
}

export default function VentasPendientesPage() {
  return (
    <div className="flex flex-1 flex-col bg-marfil">
      <RequireStaff roles={ROLES_ADMIN_CAJA}>
        <AdminNav />
        <main className="flex-1">
          <VentasPendientesContent />
        </main>
      </RequireStaff>
    </div>
  );
}
