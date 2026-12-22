import Image from "next/image";
import Link from "next/link";
import { Dancing_Script } from "next/font/google";

const script = Dancing_Script({ subsets: ["latin"], weight: ["700"] });

/**
 * Miniaturas de productos reales que combinan entre sí (paleta negro/blanco),
 * una por subcategoría más un extra, mostradas superpuestas tipo "lookbook".
 */
const MINIATURAS = [
  { src: "/images/sefora/conjunto-oxford-negro.jpg", alt: "Conjunto Oxford negro" },
  { src: "/images/sefora/bikini-zinnia-negro.jpg", alt: "Bikini Zinnia negro" },
  { src: "/images/sefora/body-bellatrix-negro.jpg", alt: "Body Bellatrix negro" },
  { src: "/images/sefora/conjunto-oxford-blanco.jpg", alt: "Conjunto Oxford blanco" },
];

/**
 * Acceso rápido a Séfora Lencería dentro del hero del home, visible sin
 * bajar. Combina las miniaturas de producto (estilo lookbook) con el menú
 * de texto compacto, como el de seforalenceria.com.
 */
export function SeforaQuickNav() {
  return (
    <Link
      href="/sefora-lenceria"
      className="group mt-1 flex w-full flex-col gap-3 rounded-[3px] border border-arena bg-blanco px-4 py-3 sm:w-auto"
    >
      <div className="flex items-center gap-3">
        <span className={`${script.className} text-2xl leading-none text-negro`} aria-hidden="true">
          Séfora
        </span>
        <span className="h-6 w-px bg-arena" aria-hidden="true" />
        <span className="text-xs uppercase tracking-[0.1em] text-chocolate">
          Bikinis · Conjuntos · Bodies
        </span>
        <span className="ml-auto shrink-0 whitespace-nowrap text-xs font-medium uppercase tracking-wider text-negro underline-offset-4 group-hover:underline">
          Ver →
        </span>
      </div>

      <div className="flex" aria-hidden="true">
        {MINIATURAS.map((foto, i) => (
          <div
            key={foto.src}
            className="relative h-12 w-12 overflow-hidden rounded-full border-2 border-blanco shadow-sm sm:h-14 sm:w-14"
            style={{ marginLeft: i === 0 ? 0 : "-0.75rem", zIndex: MINIATURAS.length - i }}
          >
            <Image src={foto.src} alt={foto.alt} fill sizes="56px" className="object-cover" />
          </div>
        ))}
      </div>
    </Link>
  );
}
