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
      className="group mt-1 block w-full overflow-hidden rounded-[3px] border border-arena"
    >
      <div className="grid grid-cols-4">
        {FOTOS.map((foto) => (
          <div key={foto.src} className="relative aspect-[3/4] overflow-hidden">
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

      <div className="flex flex-col items-center gap-2 bg-negro px-4 py-6 text-center">
        <span className="text-[11px] font-medium uppercase tracking-[0.25em] text-arena">
          Séfora Lencería
        </span>
        <span className="text-2xl font-normal tracking-tight text-blanco sm:text-3xl">
          Bikinis · Conjuntos · Bodies
        </span>
        <span className="text-sm italic text-arena">
          Venta definitiva, retiro en Punta Carretas.
        </span>
        <span className="mt-2 flex min-h-11 items-center justify-center rounded-[3px] border border-blanco px-6 text-xs font-medium uppercase tracking-wider text-blanco transition-colors group-hover:bg-blanco group-hover:text-negro">
          Ver colección
        </span>
      </div>
    </Link>
  );
}
