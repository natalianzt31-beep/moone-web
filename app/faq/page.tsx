import type { Metadata } from "next";
import { Nav } from "@/components/Nav";
import { JsonLd } from "@/components/JsonLd";
import { WHATSAPP_DISPLAY, WHATSAPP_URL } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Preguntas frecuentes",
  description:
    "Cómo reservar, talles, seña, devolución y tintorería: todo lo que necesitás saber sobre el alquiler de vestidos de fiesta en Môone, Montevideo.",
  alternates: { canonical: "/faq" },
};

const PREGUNTAS = [
  {
    pregunta: "¿Cómo alquilo una prenda?",
    respuesta:
      "Elegís la pieza en Colección y tocás \"Reservar\". Coordinamos por WhatsApp la fecha de retiro, el talle y el pago de la seña para dejarla apartada.",
  },
  {
    pregunta: "¿Cuánto tengo que pagar para reservar?",
    respuesta:
      "El alquiler se reserva con una seña del 50% del precio. El otro 50% se abona al retirar la prenda en el local.",
  },
  {
    pregunta: "¿Por cuántos días es el alquiler?",
    respuesta:
      "Las prendas se retiran el mismo día del evento o el día hábil anterior, y se devuelven el día hábil siguiente al evento. Los lunes son el día de devolución por defecto, salvo que acordemos algo diferente — es importante devolver la prenda ese mismo lunes para que todas se retiren juntas para la limpieza.",
  },
  {
    pregunta: "¿Puedo comprar una prenda en vez de alquilarla?",
    respuesta:
      "Sí. Las prendas de la sección En Venta están en venta definitiva y se abonan al 100%, no tienen seña ni devolución.",
  },
  {
    pregunta: "¿Hacen envíos de las prendas en venta?",
    respuesta:
      "Sí. En compras de venta definitiva (Séfora o prendas En Venta) superiores a $5.000 el envío es gratis. Si preferís retirar en nuestro local de Punta Carretas, te hacemos un 10% de descuento. Coordinamos el envío o el retiro por WhatsApp.",
  },
  {
    pregunta: "¿Qué pasa si la prenda se mancha o se daña?",
    respuesta:
      "Si la prenda se mancha o se daña más allá del uso normal, nos avisás de inmediato y te hacés cargo del costo de reparación o limpieza especial que corresponda. En caso de pérdida o daño irreparable, se abona el valor de reposición de la prenda — no cobramos ningún depósito de garantía por adelantado.",
  },
  {
    pregunta: "¿Tengo que llevar la prenda a la tintorería antes de devolverla?",
    respuesta:
      "No. Nosotros nos encargamos de la limpieza de cada prenda después de cada alquiler, así que la devolvés tal cual la usaste. Solo te hacés cargo de una limpieza especial si hay una mancha o daño fuera de lo normal.",
  },
  {
    pregunta: "¿Puedo cancelar o cambiar mi reserva?",
    respuesta:
      "Escribinos por WhatsApp apenas sepas que necesitás cambiar la fecha o cancelar — cuanto antes nos avises, más fácil es reacomodar todo.",
  },
  {
    pregunta: "¿Qué medios de pago aceptan?",
    respuesta:
      "La seña (o el total, si comprás una prenda en venta definitiva) podés abonarla online con Mercado Pago al reservar, o en el local. En el local aceptamos efectivo, débito, transferencia o crédito en un pago. El saldo restante del alquiler se abona al retirar la prenda, con los mismos medios de pago.",
  },
  {
    pregunta: "¿Cómo retiro y devuelvo la prenda?",
    respuesta:
      `El retiro se hace en el local de Punta Carretas, dentro de nuestro horario de atención. La devolución también podés hacerla en el local, o enviarnos la prenda por Uber. Coordinamos el horario exacto por WhatsApp al ${WHATSAPP_DISPLAY}.`,
  },
];

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: PREGUNTAS.map(({ pregunta, respuesta }) => ({
    "@type": "Question",
    name: pregunta,
    acceptedAnswer: {
      "@type": "Answer",
      text: respuesta,
    },
  })),
};

export default function FaqPage() {
  return (
    <div className="flex flex-1 flex-col bg-marfil">
      <JsonLd data={faqJsonLd} />
      <Nav />
      <main className="flex-1">
        <section className="mx-auto max-w-3xl px-4 py-10 sm:px-8 sm:py-16">
          <h1 className="text-xl font-normal tracking-tight text-negro sm:text-2xl">
            Preguntas frecuentes
          </h1>

          <div className="mt-6 flex flex-col divide-y divide-arena border-y border-arena sm:mt-8">
            {PREGUNTAS.map(({ pregunta, respuesta }) => (
              <details key={pregunta} className="group py-3 sm:py-4">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-negro sm:text-base">
                  {pregunta}
                  <span className="shrink-0 text-taupe transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-2 text-sm leading-6 text-chocolate sm:mt-3">{respuesta}</p>
              </details>
            ))}
          </div>

          <p className="mt-8 text-sm text-taupe">
            ¿Tu duda no está acá?{" "}
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-chocolate hover:underline"
            >
              Escribinos por WhatsApp
            </a>
            .
          </p>
        </section>
      </main>
    </div>
  );
}
