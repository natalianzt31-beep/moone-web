"use client";

import { useEffect, useState } from "react";
import { AdminNav } from "@/components/AdminNav";
import { RequireStaff } from "@/components/RequireStaff";
import { ROLES_SOLO_ADMIN } from "@/lib/adminAccess";
import { getSupabaseClient } from "@/lib/supabase/client";
import { MARCA_SEFORA } from "@/lib/site-config";
import { currencyFormatter } from "@/lib/site-config";
import type { Product } from "@/lib/supabase/types";

// Mismos supuestos que la planilla costos_margen_sefora.xlsx — si cambian,
// actualizar acá y en la planilla por igual.
const TRANSPORTE_TOTAL = 40000;
const IVA_TOTAL = 10736;
const CARGO_SEFORA_PCT = 0.35;

type Fila = Product & {
  transportado: number;
  cargo35: number;
  ivaProrrateado: number;
  costoFinalUnit: number;
  costoFinalTotal: number;
  margenUnit: number;
  margenPct: number;
  margenTotal: number;
};

function calcular(productos: Product[]): { filas: Fila[]; baseGenerada: number } {
  const activos = productos.filter((p) => p.estado !== "baja_definitiva");
  const base = activos.reduce((acc, p) => acc + (p.precio_venta ?? 0) * (p.stock ?? 0), 0);

  const filas: Fila[] = activos.map((p) => {
    const costo = p.costo_sefora ?? 0;
    const precio = p.precio_venta ?? 0;
    const stock = p.stock ?? 0;
    const transportado = base > 0 ? (precio / base) * TRANSPORTE_TOTAL : 0;
    const cargo35 = costo * CARGO_SEFORA_PCT;
    const ivaProrrateado = base > 0 ? (precio / base) * IVA_TOTAL : 0;
    const costoFinalUnit = costo + cargo35 + transportado + ivaProrrateado;
    const costoFinalTotal = costoFinalUnit * stock;
    const margenUnit = precio - costoFinalUnit;
    const margenPct = precio > 0 ? margenUnit / precio : 0;
    const margenTotal = margenUnit * stock;
    return { ...p, transportado, cargo35, ivaProrrateado, costoFinalUnit, costoFinalTotal, margenUnit, margenPct, margenTotal };
  });

  return { filas, baseGenerada: base };
}

export default function SeforaCostosPage() {
  const [productos, setProductos] = useState<Product[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getSupabaseClient()
      .from("products")
      .select("*")
      .eq("marca", MARCA_SEFORA)
      .order("nombre")
      .returns<Product[]>()
      .then(({ data, error }) => {
        if (error) setError(error.message);
        else setProductos(data ?? []);
      });
  }, []);

  if (error) {
    return (
      <div className="flex flex-1 flex-col bg-marfil">
        <AdminNav />
        <main className="mx-auto max-w-6xl px-4 py-10 sm:px-8">
          <p className="text-sm text-chocolate">Error: {error}</p>
        </main>
      </div>
    );
  }

  if (!productos) {
    return (
      <div className="flex flex-1 flex-col bg-marfil">
        <AdminNav />
        <main className="mx-auto max-w-6xl px-4 py-10 sm:px-8">
          <p className="text-sm text-taupe">Cargando...</p>
        </main>
      </div>
    );
  }

  const { filas, baseGenerada } = calcular(productos);
  const vendidas = productos.filter(
    (p) => p.estado === "baja_definitiva" && (p.venta_real != null || p.costo_sefora != null)
  );

  const totalStock = filas.reduce((a, f) => a + (f.stock ?? 0), 0);
  const totalCostoFinal = filas.reduce((a, f) => a + f.costoFinalTotal, 0);
  const totalMargen = filas.reduce((a, f) => a + f.margenTotal, 0);
  const totalVenta = totalCostoFinal + totalMargen;
  const margenPromedio = totalVenta > 0 ? totalMargen / totalVenta : 0;

  return (
    <div className="flex flex-1 flex-col bg-marfil">
      <RequireStaff roles={ROLES_SOLO_ADMIN}>
        <AdminNav />
        <main className="mx-auto max-w-6xl flex-1 px-4 py-8 sm:px-8">
          <h1 className="text-xl font-normal tracking-tight text-negro">Costos y margen — Séfora</h1>
          <p className="mt-1 text-xs text-taupe">
            Supuestos: transporte total {currencyFormatter.format(TRANSPORTE_TOTAL)}, IVA total{" "}
            {currencyFormatter.format(IVA_TOTAL)}, cargo de Séfora {(CARGO_SEFORA_PCT * 100).toFixed(0)}%
            sobre el costo — prorrateados por el precio de venta de cada prenda. Base ponderada actual:{" "}
            {currencyFormatter.format(baseGenerada)}.
          </p>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-[3px] border border-arena bg-blanco p-4">
              <p className="text-xs uppercase tracking-wider text-taupe">Unidades activas</p>
              <p className="mt-1 text-2xl text-negro">{totalStock}</p>
            </div>
            <div className="rounded-[3px] border border-arena bg-blanco p-4">
              <p className="text-xs uppercase tracking-wider text-taupe">Costo final total</p>
              <p className="mt-1 text-2xl text-negro">{currencyFormatter.format(totalCostoFinal)}</p>
            </div>
            <div className="rounded-[3px] border border-arena bg-blanco p-4">
              <p className="text-xs uppercase tracking-wider text-taupe">Margen total</p>
              <p className="mt-1 text-2xl text-negro">{currencyFormatter.format(totalMargen)}</p>
            </div>
            <div className="rounded-[3px] border border-arena bg-blanco p-4">
              <p className="text-xs uppercase tracking-wider text-taupe">Margen promedio</p>
              <p className="mt-1 text-2xl text-negro">{(margenPromedio * 100).toFixed(1)}%</p>
            </div>
          </div>

          <div className="mt-8 overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-xs">
              <thead>
                <tr className="border-b border-arena text-taupe">
                  <th className="py-2 pr-3">SKU</th>
                  <th className="py-2 pr-3">Modelo</th>
                  <th className="py-2 pr-3">Talle</th>
                  <th className="py-2 pr-3">Color</th>
                  <th className="py-2 pr-3 text-right">Stock</th>
                  <th className="py-2 pr-3 text-right">Costo</th>
                  <th className="py-2 pr-3 text-right">Costo final</th>
                  <th className="py-2 pr-3 text-right">Precio venta</th>
                  <th className="py-2 pr-3 text-right">Margen</th>
                  <th className="py-2 pr-3 text-right">Margen %</th>
                </tr>
              </thead>
              <tbody>
                {filas
                  .slice()
                  .sort((a, b) => a.margenPct - b.margenPct)
                  .map((f) => (
                    <tr key={f.id} className="border-b border-arena/50">
                      <td className="py-1.5 pr-3 text-taupe">{f.sku}</td>
                      <td className="py-1.5 pr-3 text-negro">{f.nombre}</td>
                      <td className="py-1.5 pr-3 text-negro">{f.talle}</td>
                      <td className="py-1.5 pr-3 text-negro">{f.color}</td>
                      <td className="py-1.5 pr-3 text-right text-negro">{f.stock}</td>
                      <td className="py-1.5 pr-3 text-right text-negro">
                        {f.costo_sefora != null ? currencyFormatter.format(f.costo_sefora) : "—"}
                      </td>
                      <td className="py-1.5 pr-3 text-right text-negro">
                        {currencyFormatter.format(f.costoFinalUnit)}
                      </td>
                      <td className="py-1.5 pr-3 text-right text-negro">
                        {currencyFormatter.format(f.precio_venta ?? 0)}
                      </td>
                      <td className="py-1.5 pr-3 text-right text-negro">
                        {currencyFormatter.format(f.margenUnit)}
                      </td>
                      <td className="py-1.5 pr-3 text-right text-negro">{(f.margenPct * 100).toFixed(1)}%</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

          {vendidas.length > 0 && (
            <div className="mt-10">
              <h2 className="text-sm font-medium uppercase tracking-wider text-taupe">
                Vendidas / dadas de baja (histórico)
              </h2>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[800px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-arena text-taupe">
                      <th className="py-2 pr-3">SKU</th>
                      <th className="py-2 pr-3">Modelo</th>
                      <th className="py-2 pr-3">Talle / color</th>
                      <th className="py-2 pr-3 text-right">Costo</th>
                      <th className="py-2 pr-3 text-right">Precio catálogo</th>
                      <th className="py-2 pr-3 text-right">Venta real</th>
                      <th className="py-2 pr-3 text-right">Envío real</th>
                      <th className="py-2 pr-3">Canal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {vendidas.map((p) => (
                      <tr key={p.id} className="border-b border-arena/50 bg-crema/60">
                        <td className="py-1.5 pr-3 text-taupe">{p.sku}</td>
                        <td className="py-1.5 pr-3 text-negro line-through">{p.nombre}</td>
                        <td className="py-1.5 pr-3 text-negro">
                          {p.talle} · {p.color}
                        </td>
                        <td className="py-1.5 pr-3 text-right text-negro">
                          {p.costo_sefora != null ? currencyFormatter.format(p.costo_sefora) : "—"}
                        </td>
                        <td className="py-1.5 pr-3 text-right text-negro">
                          {p.precio_venta != null ? currencyFormatter.format(p.precio_venta) : "—"}
                        </td>
                        <td className="py-1.5 pr-3 text-right text-negro">
                          {p.venta_real != null ? currencyFormatter.format(p.venta_real) : "—"}
                        </td>
                        <td className="py-1.5 pr-3 text-right text-negro">
                          {p.costo_envio_real != null ? currencyFormatter.format(p.costo_envio_real) : "—"}
                        </td>
                        <td className="py-1.5 pr-3 text-negro">{p.canal_venta_real ?? "moone.com.uy"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </RequireStaff>
    </div>
  );
}
