import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Nav } from "@/components/Nav";
import { JsonLd } from "@/components/JsonLd";
import { TallerCarousel } from "@/components/TallerCarousel";
import { AgendaTurnoForm } from "@/app/turnos/AgendaTurnoForm";
import { turnosEnabled } from "@/lib/features";
import { BUSINESS, absoluteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Confección a medida de vestidos de fiesta",
  description:
    "Confección a medida con nuestra modista en Punta Carretas, Montevideo: mostranos el vestido que querés lograr y lo hacemos realidad. Turnos viernes de 14 a 18 y sábados de 10 a 18.",
  alternates: { canonical: "/turnos" },
};

const serviceJsonLd = {
  "@context": "https://schema.org",
  "@type": "Service",
  serviceType: "Confección a medida de vestidos de fiesta",
  provider: {
    "@type": "ClothingStore",
    name: BUSINESS.name,
    telephone: BUSINESS.phone,
    address: {
      "@type": "PostalAddress",
      streetAddress: BUSINESS.address.streetAddress,
      addressLocality: BUSINESS.address.addressLocality,
      addressRegion: BUSINESS.address.addressRegion,
      addressCountry: BUSINESS.address.addressCountry,
    },
  },
  areaServed: "Montevideo, Uruguay",
  url: absoluteUrl("/turnos"),
};

const breadcrumbJsonLd = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Inicio", item: absoluteUrl("/") },
    { "@type": "ListItem", position: 2, name: "Confección a medida", item: absoluteUrl("/turnos") },
  ],
};

export default function TurnosPage() {
  if (!turnosEnabled) {
    redirect("/");
  }

  return (
    <div className="flex flex-1 flex-col bg-marfil">
      <JsonLd data={serviceJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />
      <Nav />
      <main className="flex-1">
        <section className="mx-auto max-w-xl px-4 py-10 sm:px-8 sm:py-16">
          <p className="text-xs font-medium uppercase tracking-[0.15em] text-taupe">
            Môone
          </p>
          <h1 className="mt-2 text-2xl font-normal tracking-tight text-negro sm:text-3xl">
            Turno con la <em className="font-normal not-italic text-chocolate">modista</em>
          </h1>
          <p className="mt-4 text-base leading-7 text-chocolate">
            Confección a medida de vestidos de fiesta en Punta Carretas: mostranos el vestido que
            querés lograr y agendá un horario para probarte y ajustarlo con nuestra modista.
            Atendemos los <strong className="font-medium text-negro">viernes de 14 a 18</strong> y
            los <strong className="font-medium text-negro">sábados de 10 a 18</strong>, en turnos
            de media hora.
          </p>

          <TallerCarousel />

          <div className="mt-10">
            <AgendaTurnoForm />
          </div>
        </section>
      </main>
    </div>
  );
}
