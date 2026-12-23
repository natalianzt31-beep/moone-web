import { permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import { getSupabaseClient } from "@/lib/supabase/client";
import { absoluteUrl } from "@/lib/site";
import { MARCA_SEFORA } from "@/lib/site-config";
import { JsonLd } from "@/components/JsonLd";
import { ProductoClient } from "./ProductoClient";

async function getProducto(sku: string) {
  const { data } = await getSupabaseClient()
    .from("products")
    .select(
      "categoria, slug, nombre, color, talle, descripcion_web, fotos, foto_url, estado, precio_venta, marca, disponible"
    )
    .eq("sku", sku)
    .maybeSingle();

  return data;
}

export async function generateMetadata({
  params,
}: PageProps<"/p/[sku]">): Promise<Metadata> {
  const { sku } = await params;
  const product = await getProducto(sku);
  if (!product || product.estado === "baja_definitiva") return {};

  const detalles = [product.color, product.talle ? `talle ${product.talle}` : null]
    .filter(Boolean)
    .join(", ");
  const title = `${product.nombre}${detalles ? ` – ${detalles}` : ""}`;
  const esSeforaVenta = product.categoria === "accesorio" && product.precio_venta != null;
  const description =
    product.descripcion_web ??
    (esSeforaVenta
      ? `Comprá "${product.nombre}"${detalles ? ` (${detalles})` : ""} en Môone, Montevideo. Lencería y trajes de baño Séfora, venta definitiva. Retiro en Punta Carretas.`
      : `Conocé "${product.nombre}" en Môone Rental Boutique, Montevideo.`);
  const foto = product.fotos?.[0] ?? product.foto_url ?? undefined;

  return {
    title,
    description,
    alternates: { canonical: `/p/${sku}` },
    openGraph: {
      title,
      description,
      images: foto ? [{ url: absoluteUrl(foto) }] : undefined,
    },
  };
}

export default async function ProductoPorSkuPage({
  params,
}: PageProps<"/p/[sku]">) {
  const { sku } = await params;
  const product = await getProducto(sku);

  // Los vestidos ya tienen su URL linda en /vestidos/[slug]: mandamos para
  // allá con un 308 (redirect permanente) para no perder el SEO de estas
  // etiquetas viejas. El sku queda como query param para que, si quien
  // escaneó la etiqueta física es staff, lo mandemos directo a editar ese
  // producto puntual (ver VestidoDetailClient).
  if (product?.categoria === "vestido" && product.slug) {
    permanentRedirect(`/vestidos/${product.slug}?sku=${encodeURIComponent(sku)}`);
  }

  if (!product || product.estado === "baja_definitiva") {
    return <ProductoClient sku={sku} />;
  }

  const foto = product.fotos?.[0] ?? product.foto_url ?? undefined;
  const esSefora = product.marca === MARCA_SEFORA;

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.nombre,
    description: product.descripcion_web ?? undefined,
    image: foto ? absoluteUrl(foto) : undefined,
    brand: product.marca ? { "@type": "Brand", name: product.marca } : undefined,
    category: esSefora ? "Lencería y trajes de baño" : undefined,
    ...(product.precio_venta != null
      ? {
          offers: {
            "@type": "Offer",
            price: product.precio_venta,
            priceCurrency: "UYU",
            availability: product.disponible
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
            url: absoluteUrl(`/p/${sku}`),
          },
        }
      : {}),
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Inicio", item: absoluteUrl("/") },
      esSefora
        ? { "@type": "ListItem", position: 2, name: "Séfora Lencería", item: absoluteUrl("/sefora-lenceria") }
        : { "@type": "ListItem", position: 2, name: "En Venta", item: absoluteUrl("/coleccion/en-venta") },
      { "@type": "ListItem", position: 3, name: product.nombre, item: absoluteUrl(`/p/${sku}`) },
    ],
  };

  return (
    <>
      <JsonLd data={productJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />
      <ProductoClient sku={sku} />
    </>
  );
}
