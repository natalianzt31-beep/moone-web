"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { AdminNav } from "@/components/AdminNav";
import { RequireStaff } from "@/components/RequireStaff";
import { ROLES_ADMIN_CAJA } from "@/lib/adminAccess";
import { getSupabaseClient } from "@/lib/supabase/client";
import { currencyFormatter } from "@/lib/site-config";
import { normalizar } from "@/lib/texto";
import type { Client } from "@/lib/supabase/types";

const inputClass =
  "min-h-11 rounded-[3px] border border-taupe bg-blanco px-3 py-2 text-sm text-negro focus:border-negro focus:outline-none";

const ESTADO_LABEL: Record<string, string> = {
  reservado: "Reservado",
  confirmado_retiro: "Confirmado para retiro",
  retirado: "Retirado",
  en_limpieza: "En limpieza",
  devuelto: "Devuelto",
  vencido: "Vencido",
  cancelado: "Cancelado",
};

function fotoPrincipal(p: { fotos?: string[] | null; foto_url?: string | null } | null | undefined) {
  return p?.fotos?.[0] ?? p?.foto_url ?? null;
}

/** "2026-11-27" -> "27/11/26" */
function formatFechaCorta(iso: string): string {
  const [anio, mes, dia] = iso.split("-");
  return `${dia}/${mes}/${anio.slice(2)}`;
}

type ReservaCliente = {
  id: string;
  pedido_id: string | null;
  numero_pedido: number | null;
  fecha_retiro: string;
  fecha_devolucion: string;
  estado: string;
  tipo: "alquiler" | "venta";
  precio_total: number;
  senia: number;
  saldo_pagado: boolean;
  medio_pago: string | null;
  eticket_numero: string | null;
  products: { sku: string; nombre: string; talle: string | null; fotos: string[] | null; foto_url: string | null } | null;
};

type Pedido = {
  key: string;
  numeroPedido: number | null;
  fechaRetiro: string;
  items: ReservaCliente[];
};

function agruparPorPedido(filas: ReservaCliente[]): Pedido[] {
  const grupos = new Map<string, ReservaCliente[]>();
  for (const f of filas) {
    const key = f.pedido_id ?? f.id;
    const lista = grupos.get(key) ?? [];
    lista.push(f);
    grupos.set(key, lista);
  }
  return [...grupos.entries()]
    .map(([key, items]) => ({
      key,
      numeroPedido: items[0].numero_pedido,
      fechaRetiro: items[0].fecha_retiro,
      items,
    }))
    .sort((a, b) => (a.fechaRetiro < b.fechaRetiro ? 1 : -1));
}

function HistorialClienta({ client }: { client: Client }) {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      const { data, error } = await getSupabaseClient()
        .from("reservations")
        .select(
          "id, pedido_id, numero_pedido, fecha_retiro, fecha_devolucion, estado, tipo, precio_total, senia, saldo_pagado, medio_pago, eticket_numero, products(sku, nombre, talle, fotos, foto_url)"
        )
        .eq("client_id", client.id)
        .order("fecha_retiro", { ascending: false });

      if (cancelled) return;
      if (error) {
        setError(error.message);
        setLoading(false);
        return;
      }
      setPedidos(agruparPorPedido((data ?? []) as unknown as ReservaCliente[]));
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [client.id]);

  if (loading) return <p className="text-sm text-taupe">Cargando...</p>;
  if (error) return <p className="text-sm text-chocolate">Error al cargar: {error}</p>;
  if (pedidos.length === 0) {
    return <p className="text-sm text-taupe">Esta clienta todavía no tiene ningún pedido cargado.</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      {pedidos.map((p) => {
        const cancelado = p.items.every((it) => it.estado === "cancelado");
        return (
          <div
            key={p.key}
            className={`rounded-[3px] border p-4 ${cancelado ? "border-arena bg-crema opacity-60" : "border-arena bg-blanco"}`}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm font-medium text-negro">
                Pedido #{p.numeroPedido ?? "—"}
                {cancelado && (
                  <span className="ml-2 text-xs font-normal uppercase tracking-wider text-taupe">
                    Cancelado
                  </span>
                )}
              </p>
              <span className="text-xs text-taupe">
                Retiro {formatFechaCorta(p.fechaRetiro)} · Devolución{" "}
                {formatFechaCorta(p.items[0].fecha_devolucion)}
              </span>
            </div>
            <ul className="mt-3 flex flex-col gap-2">
              {p.items.map((it) => {
                const foto = fotoPrincipal(it.products);
                return (
                  <li key={it.id} className="flex items-center gap-3 text-sm text-chocolate">
                    <div className="relative h-20 w-14 shrink-0 overflow-hidden rounded-[3px] border border-arena bg-crema">
                      {foto && (
                        <Image
                          src={foto}
                          alt={it.products?.nombre ?? ""}
                          fill
                          sizes="56px"
                          className="object-cover"
                        />
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="text-negro">
                        {it.products?.nombre ?? "Prenda"}
                        {it.products?.sku && (
                          <span className="ml-1 text-xs uppercase tracking-wider text-taupe">
                            (
                            {[it.products.sku, it.products.talle ? `talle ${it.products.talle}` : null]
                              .filter(Boolean)
                              .join(" · ")}
                            )
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-taupe">
                        {it.tipo === "venta" ? "Venta — no se devuelve" : ESTADO_LABEL[it.estado] ?? it.estado}
                        {" · "}
                        {currencyFormatter.format(it.precio_total)}
                        {" · "}
                        {it.saldo_pagado || it.senia >= it.precio_total
                          ? "Pagado"
                          : `Seña ${currencyFormatter.format(it.senia)}`}
                        {it.medio_pago ? ` · ${it.medio_pago}` : ""}
                        {it.eticket_numero ? ` · Factura N° ${it.eticket_numero}` : ""}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

function BuscarClientaContent() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [busqueda, setBusqueda] = useState("");
  const [clientId, setClientId] = useState("");

  useEffect(() => {
    async function load() {
      setLoadingData(true);
      const { data } = await getSupabaseClient().from("clients").select("*").order("nombre");
      setClients(data ?? []);
      setLoadingData(false);
    }
    load();
  }, []);

  const resultados = useMemo(() => {
    const q = normalizar(busqueda.trim());
    if (!q) return [];
    return clients
      .filter((c) => normalizar(c.nombre).includes(q) || (c.celular ?? "").includes(q))
      .slice(0, 20);
  }, [clients, busqueda]);

  const clienteElegida = clients.find((c) => c.id === clientId);

  if (loadingData) return <p className="text-sm text-taupe">Cargando...</p>;

  return (
    <div className="flex flex-col gap-6">
      <div className="max-w-xl">
        <label className="flex flex-col gap-1 text-sm text-negro">
          Buscar por nombre o celular
          <input
            type="text"
            value={busqueda}
            onChange={(e) => {
              setBusqueda(e.target.value);
              setClientId("");
            }}
            placeholder="Ej. Katalina Vio"
            className={inputClass}
          />
        </label>
        {busqueda.trim() && !clienteElegida && (
          <div className="mt-2 flex flex-col overflow-hidden rounded-[3px] border border-arena bg-blanco">
            {resultados.length === 0 ? (
              <p className="px-3 py-3 text-sm text-taupe">No encontramos ninguna clienta con eso.</p>
            ) : (
              resultados.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setClientId(c.id);
                    setBusqueda(c.nombre);
                  }}
                  className="flex min-h-11 w-full items-center justify-between px-3 text-left text-sm text-negro hover:bg-crema"
                >
                  <span>{c.nombre}</span>
                  <span className="text-taupe">{c.celular}</span>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {clienteElegida && (
        <div className="flex flex-col gap-6">
          <div>
            <p className="text-sm font-medium text-negro">{clienteElegida.nombre}</p>
            <p className="mt-1 text-xs text-taupe">
              {clienteElegida.celular ?? "Sin celular"} · {clienteElegida.documento ?? "Sin cédula"} ·{" "}
              {clienteElegida.email ?? "Sin mail"}
            </p>
          </div>
          <div>
            <h2 className="text-sm font-medium uppercase tracking-wider text-chocolate">
              Pedidos de esta clienta
            </h2>
            <div className="mt-2">
              <HistorialClienta client={clienteElegida} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminClientaPage() {
  return (
    <div className="flex flex-1 flex-col bg-marfil">
      <RequireStaff roles={ROLES_ADMIN_CAJA}>
        <AdminNav />
        <main className="flex-1">
          <div className="mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-10">
            <h1 className="text-xl font-normal tracking-tight text-negro sm:text-2xl">
              Buscar clienta
            </h1>
            <p className="mt-1 text-sm text-chocolate">
              Buscá por nombre o celular para ver todos los pedidos que le cargamos, pasados y
              presentes.
            </p>
            <div className="mt-8">
              <BuscarClientaContent />
            </div>
          </div>
        </main>
      </RequireStaff>
    </div>
  );
}
