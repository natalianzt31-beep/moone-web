import type { MetadataRoute } from "next";
import { CATEGORIAS, ACCESORIOS_SUBCATEGORIAS, EN_VENTA_SUBCATEGORIAS } from "@/lib/site-config";
import { getSupabaseClient } from "@/lib/supabase/client";
import { absoluteUrl } from "@/lib/site";
import { turnosEnabled } from "@/lib/features";

const RUTAS_COLECCION = [
  ...CATEGORIAS.map((c) => `/coleccion/${c.slug}`),
  "/coleccion/accesorios",
  ...ACCESORIOS_SUBCATEGORIAS.map((s) => `/coleccion/accesorios/${s.slug}`),
  "/coleccion/en-venta",
  ...EN_VENTA_SUBCATEGORIAS.map((s) => `/coleccion/en-venta/${s.slug}`),
];

const PAGINAS_ESTATICAS = [
  { path: "/", changeFrequency: "weekly" as const, priority: 1 },
  { path: "/coleccion", changeFrequency: "weekly" as const, priority: 0.8 },
  { path: "/sale", changeFrequency: "daily" as const, priority: 0.6 },
  { path: "/faq", changeFrequency: "monthly" as const, priority: 0.5 },
  { path: "/como-funciona-el-alquiler", changeFrequency: "monthly" as const, priority: 0.5 },
  { path: "/nosotras", changeFrequency: "monthly" as const, priority: 0.5 },
  { path: "/sefora-lenceria", changeFrequency: "weekly" as const, priority: 0.6 },
  { path: "/privacidad", changeFrequency: "yearly" as const, priority: 0.1 },
  { path: "/terminos", changeFrequency: "yearly" as const, priority: 0.1 },
  // Mi Cuenta queda afuera a propósito: son páginas de sesión, no contenido público a indexar.
  ...(turnosEnabled
    ? [{ path: "/turnos", changeFrequency: "weekly" as const, priority: 0.6 }]
    : []),
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ data: vestidos, error: vestidosError }, { data: enVenta, error: enVentaError }] =
    await Promise.all([
      getSupabaseClient()
        .from("products")
        .select("slug")
        .eq("categoria", "vestido")
        .neq("estado", "baja_definitiva"),
      // Productos en venta que no son vestidos (Séfora y otros accesorios en
      // venta): cada uno vive en su propia URL /p/[sku], sin agrupar por
      // talle como los vestidos, así que cada sku disponible entra por
      // separado.
      getSupabaseClient()
        .from("products")
        .select("sku")
        .eq("categoria", "accesorio")
        .eq("disponible", true)
        .not("precio_venta", "is", null)
        .neq("estado", "baja_definitiva"),
    ]);

  if (vestidosError) throw new Error(vestidosError.message);
  if (enVentaError) throw new Error(enVentaError.message);

  const slugsVestidos = Array.from(new Set((vestidos ?? []).map((p) => p.slug)));
  const skusEnVenta = Array.from(new Set((enVenta ?? []).map((p) => p.sku)));

  return [
    ...PAGINAS_ESTATICAS.map(({ path, changeFrequency, priority }) => ({
      url: absoluteUrl(path),
      changeFrequency,
      priority,
    })),
    ...RUTAS_COLECCION.map((path) => ({
      url: absoluteUrl(path),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...slugsVestidos.map((slug) => ({
      url: absoluteUrl(`/vestidos/${slug}`),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...skusEnVenta.map((sku) => ({
      url: absoluteUrl(`/p/${sku}`),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
