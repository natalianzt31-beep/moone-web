import type { Metadata } from "next";
import { Nav } from "@/components/Nav";

export const metadata: Metadata = {
  title: "Bases del Sorteo de Reyes",
  description: "Bases y condiciones del Sorteo de Reyes de Môone y Séfora Lencería.",
  alternates: { canonical: "/sorteo" },
  // Solo se llega con el link: no va en el menú, el sitemap ni en buscadores.
  robots: { index: false, follow: false },
};

type Bloque = string | string[];

const RESUMEN = [
  { etiqueta: "Premio", valor: "Vale de $3.000" },
  { etiqueta: "Participás hasta", valor: "10 de enero, 23:59" },
  { etiqueta: "Sorteo", valor: "11 de enero, 18:00" },
];

const SECCIONES: { titulo: string; bloques: Bloque[] }[] = [
  {
    titulo: "Quién organiza",
    bloques: [
      "Môone Rental Boutique, empresa unipersonal de Natalia Nuñez Tricárico, RUT 217225560019, con domicilio en Prudencio Vázquez y Vega 887 esq. Sarmiento, Montevideo (en adelante, “la organizadora”). Participa también la marca Séfora Lencería. Es una acción para dar a conocer ambas marcas en Instagram y no está vinculada a la compra de ningún producto.",
    ],
  },
  {
    titulo: "Vigencia y lugar",
    bloques: [
      "Se participa desde la publicación del reel del sorteo, el 26 de diciembre de 2026, hasta el domingo 10 de enero de 2027 a las 23:59, hora de Uruguay. Es válido en todo el territorio uruguayo.",
    ],
  },
  {
    titulo: "Quiénes pueden participar",
    bloques: [
      "Personas mayores de 18 años que residan en Uruguay y tengan una cuenta de Instagram propia. No pueden participar las personas que trabajan en Môone o en Séfora Lencería, ni sus familiares directos.",
    ],
  },
  {
    titulo: "Cómo participar",
    bloques: [
      [
        "Seguir en Instagram a @moonerentalboutique y a @sefora_lenceria.",
        "Dejar un comentario en el reel del sorteo, durante la vigencia.",
      ],
      "La participación es gratuita y sin obligación de compra. Cada persona tiene una sola chance, aunque comente más de una vez. No es necesario etiquetar a nadie, compartir la publicación ni mencionar un producto.",
    ],
  },
  {
    titulo: "Premio",
    bloques: [
      "Un único vale de $3.000 (tres mil pesos uruguayos) para usar en artículos de Séfora Lencería disponibles en el local de Môone al momento del canje.",
      [
        "Se usa en una sola compra y no se entrega diferencia a favor.",
        "Si los artículos elegidos superan ese valor, se puede abonar la diferencia.",
        "No se canjea por dinero. Puede cederse a otra persona avisando antes a la organizadora.",
      ],
    ],
  },
  {
    titulo: "Sorteo",
    bloques: [
      "Se realiza el lunes 11 de enero de 2027 a las 18:00, en el local de Môone, con una herramienta de selección al azar entre los comentarios válidos. Se eligen una persona ganadora y dos suplentes, en orden. La organizadora graba el procedimiento y conserva el registro.",
    ],
  },
  {
    titulo: "Aviso a la persona ganadora",
    bloques: [
      "El resultado se publica ese mismo día en las historias de ambas cuentas, y se avisa por mensaje directo desde @moonerentalboutique. La persona ganadora tiene 72 horas para responder y acreditar que cumple estas bases. Si no responde o no las cumple, el premio pasa a la persona suplente que siga.",
      "Nunca pedimos datos de tarjetas, contraseñas ni pagos para entregar el premio.",
    ],
  },
  {
    titulo: "Entrega y plazo de uso",
    bloques: [
      "El vale se retira en el local presentando documento de identidad y puede usarse hasta 60 días corridos después del aviso. Horario: lunes a viernes de 14 a 20 y sábados de 10 a 16. Al recibirlo se firma una constancia de entrega. Los traslados corren por cuenta de quien gana.",
    ],
  },
  {
    titulo: "Motivos de exclusión",
    bloques: [
      "Quedan afuera las cuentas falsas o automatizadas, las creadas solo para participar en sorteos y los comentarios ofensivos o que infrinjan las normas de Instagram.",
    ],
  },
  {
    titulo: "Datos personales e imagen",
    bloques: [
      "Los datos se usan solo para gestionar el sorteo y entregar el premio, según la Ley 18.331 de Protección de Datos Personales. Para acceder a ellos, corregirlos o eliminarlos, escribir a contacto@moone.com.uy. Al participar, se acepta que se publique el nombre de usuario de quien gane. Cualquier foto o video requiere su permiso previo.",
    ],
  },
  {
    titulo: "Instagram",
    bloques: [
      "Este sorteo no está patrocinado, avalado ni administrado por Instagram, ni asociado a esa plataforma. Al participar, cada persona libera a Instagram de toda responsabilidad vinculada con el sorteo.",
    ],
  },
  {
    titulo: "Cambios e imprevistos",
    bloques: [
      "Si por fuerza mayor o por una falla ajena a la organizadora hubiera que modificar una fecha, se informará en ambas cuentas, sin perjudicar a quienes ya participaron.",
    ],
  },
  {
    titulo: "Aceptación, consultas y ley aplicable",
    bloques: [
      "Participar implica aceptar estas bases. Las consultas se reciben en contacto@moone.com.uy. Rigen las leyes de Uruguay y, ante un conflicto, son competentes los juzgados de Montevideo, sin perjuicio de los derechos de las personas consumidoras.",
    ],
  },
];

export default function SorteoPage() {
  return (
    <div className="flex flex-1 flex-col bg-marfil">
      <Nav />
      <main className="flex-1">
        <section className="mx-auto max-w-3xl px-4 py-10 sm:px-8 sm:py-16">
          <h1 className="text-xl font-normal tracking-tight text-negro sm:text-2xl">
            Sorteo de Reyes: bases y condiciones
          </h1>

          <dl className="mt-6 grid gap-4 border-y border-arena py-5 sm:grid-cols-3">
            {RESUMEN.map(({ etiqueta, valor }) => (
              <div key={etiqueta}>
                <dt className="text-sm text-taupe">{etiqueta}</dt>
                <dd className="mt-1 text-base font-medium text-negro">{valor}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-8 flex flex-col gap-8">
            {SECCIONES.map(({ titulo, bloques }, i) => (
              <div key={titulo}>
                <h2 className="text-base font-medium text-negro sm:text-lg">
                  {i + 1}. {titulo}
                </h2>
                {bloques.map((bloque, j) =>
                  typeof bloque === "string" ? (
                    <p key={j} className="mt-2 text-sm leading-6 text-chocolate">
                      {bloque}
                    </p>
                  ) : (
                    <ul key={j} className="mt-2 list-disc pl-5 text-sm leading-6 text-chocolate">
                      {bloque.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  )
                )}
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
