import Image from "next/image";
import Link from "next/link";

/**
 * Fotos reales de Séfora, en rectángulos (no círculos), estilo el banner
 * "Colección Exclusive" de seforalenceria.com: tira de 4 fotos + bloque
 * oscuro con título y CTA.
 */
const FOTOS = [
  { src: "/images/sefora/conjunto-oxford-negro.jpg", alt: "Conjunto Oxford negro" },
  { src: "/images/sefora/bikini-lume-negro.jpg", alt: "Bikini Lume negro" },
  { src: "/images/sefora/body-bellatrix-negro.jpg", alt: "Body Bellatrix negro" },
  { src: "/images/sefora/conjunto-oxford-blanco.jpg", alt: "Conjunto Oxford blanco" },
];

/**
 * Banner de Séfora dentro del hero del home, visible sin bajar — mismo
 * lugar donde antes iba el acceso rápido con miniaturas circulares.
 */
export function SeforaQuickNav() {
  return (
    <Link
      href="/sefora-lenceria"
      className="group my-2 block w-full overflow-hidden rounded-[3px] border border-arena sm:my-8"
    >
      <div className="grid grid-cols-4">
        {FOTOS.map((foto) => (
          <div key={foto.src} className="relative aspect-square overflow-hidden sm:aspect-[3/4]">
            <Image
              src={foto.src}
              alt={foto.alt}
              fill
              sizes="(min-width: 640px) 150px, 25vw"
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
          </div>
        ))}
      </div>

      <div className="flex flex-col items-center gap-0.5 bg-negro px-4 py-2 text-center sm:gap-2 sm:py-6">
        <span className="text-[9px] font-medium uppercase tracking-[0.25em] text-arena sm:text-[11px]">
          Séfora Lencería
        </span>
        <span className="text-base font-normal tracking-tight text-blanco sm:text-3xl">
          Bikinis · Conjuntos · Bodies
        </span>
        <span className="text-[10px] italic text-arena sm:text-sm">
          Venta definitiva, retiro en Punta Carretas.
        </span>
        <span className="mt-1 flex min-h-7 items-center justify-center rounded-[3px] border border-blanco px-6 text-[10px] font-medium uppercase tracking-wider text-blanco transition-colors group-hover:bg-blanco group-hover:text-negro sm:mt-2 sm:min-h-11 sm:text-xs">
          Ver colección
        </span>
      </div>
    </Link>
  );
}
