import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Nav } from "@/components/Nav";
import { JsonLd } from "@/components/JsonLd";
import { SeforaQuickNav } from "@/components/SeforaQuickNav";
import { DIRECCION } from "@/lib/site-config";
import { BUSINESS, absoluteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Alquiler de vestidos de fiesta en Punta Carretas",
  description:
    "Alquilá vestidos, monos, sandalias y carteras para tus fiestas en Montevideo. Probalos en nuestro local de Punta Carretas, con asesoramiento.",
};

const clothingStoreJsonLd = {
  "@context": "https://schema.org",
  "@type": "ClothingStore",
  name: BUSINESS.name,
  description: BUSINESS.description,
  url: absoluteUrl("/"),
  image: absoluteUrl("/tienda.jpg"),
  telephone: BUSINESS.phone,
  email: BUSINESS.email,
  priceRange: BUSINESS.priceRange,
  address: {
    "@type": "PostalAddress",
    streetAddress: BUSINESS.address.streetAddress,
    addressLocality: BUSINESS.address.addressLocality,
    addressRegion: BUSINESS.address.addressRegion,
    addressCountry: BUSINESS.address.addressCountry,
  },
  openingHoursSpecification: BUSINESS.openingHours.map((horario) => ({
    "@type": "OpeningHoursSpecification",
    dayOfWeek: horario.dayOfWeek,
    opens: horario.opens,
    closes: horario.closes,
  })),
  areaServed: BUSINESS.areaServed,
  ...(BUSINESS.sameAs.length > 0 ? { sameAs: BUSINESS.sameAs } : {}),
};

export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-marfil">
      <JsonLd data={clothingStoreJsonLd} />
      <Nav />
      <main className="flex-1">
        <section className="mx-auto grid max-w-6xl gap-3 px-4 py-3 sm:gap-8 sm:px-8 sm:py-16 lg:grid-cols-2 lg:items-center lg:gap-12 lg:py-24">
          <div className="flex flex-col items-start gap-2 sm:gap-6">
            <h1 className="text-xl font-normal tracking-tight text-negro sm:text-4xl lg:text-5xl">
              Vestí un momento único.
            </h1>
            <p className="max-w-xl text-xs leading-5 text-chocolate sm:text-lg sm:leading-8">
              Alquilá vestidos, monos, sandalias, carteras y abrigos de una
              colección elegida pieza por pieza. Reservá online y retirá en
              Punta Carretas.
            </p>
            <div className="flex w-full flex-wrap gap-2 sm:w-auto sm:gap-4">
              <Link
                href="/coleccion"
                className="flex min-h-9 flex-1 items-center justify-center rounded-[3px] bg-negro px-6 py-2 text-center text-xs font-medium text-blanco transition-colors hover:bg-chocolate sm:min-h-11 sm:py-3 sm:text-sm sm:flex-none"
              >
                Ver colección
              </Link>
              <Link
                href="/nosotras"
                className="flex min-h-9 flex-1 items-center justify-center rounded-[3px] border border-negro px-6 py-2 text-center text-xs font-medium text-negro transition-colors hover:border-chocolate hover:text-chocolate sm:min-h-11 sm:py-3 sm:text-sm sm:flex-none"
              >
                Conocenos
              </Link>
            </div>
          </div>

          <div className="relative aspect-[2/1] overflow-hidden rounded-[3px] border border-arena sm:aspect-square">
            <Image
              src="/tienda.jpg"
              alt="Interior de Môone Rental Boutique"
              fill
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
              preload
            />
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 sm:px-8">
          <SeforaQuickNav />
        </section>

        <section className="bg-crema">
          <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:flex-row sm:justify-between sm:gap-8 sm:px-8 sm:py-12">
            <div>
              <h2 className="text-sm font-medium uppercase tracking-wider text-taupe">
                Dirección
              </h2>
              <p className="mt-1 text-base text-negro">{DIRECCION}</p>
            </div>
            <div>
              <h2 className="text-sm font-medium uppercase tracking-wider text-taupe">
                Horario
              </h2>
              <p className="mt-1 text-base text-negro">Lunes a viernes de 14 a 20hs</p>
              <p className="text-base text-negro">Sábados de 10 a 16hs</p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
