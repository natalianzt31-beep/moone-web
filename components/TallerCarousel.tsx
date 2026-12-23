"use client";

import { useState } from "react";
import Image from "next/image";

const FOTOS = [
  { src: "/images/turnos/proceso-ajuste-verde.jpg", alt: "Nuestra modista ajustando un vestido verde en el taller" },
  { src: "/images/turnos/clienta-graduacion-verde.jpg", alt: "Clienta con vestido verde de graduación confeccionado a medida" },
  { src: "/images/turnos/clienta-blanco-tiara.jpg", alt: "Clienta con vestido blanco de fiesta de quince confeccionado a medida" },
  { src: "/images/turnos/clienta-beige-volados.jpg", alt: "Clienta con vestido beige de volados confeccionado a medida" },
  { src: "/images/turnos/clienta-brillos-evento.jpg", alt: "Clienta con vestido de brillos confeccionado a medida" },
] as const;

/**
 * Mezcla fotos del proceso en el taller con el resultado puesto, para
 * mostrar el trabajo de la modista sin encasillarlo como un carrousel de
 * "testimonios" — ver /turnos.
 */
export function TallerCarousel() {
  const [index, setIndex] = useState(0);

  function next() {
    setIndex((i) => (i + 1) % FOTOS.length);
  }

  function prev() {
    setIndex((i) => (i - 1 + FOTOS.length) % FOTOS.length);
  }

  return (
    <div className="mt-8">
      <p className="text-xs font-medium uppercase tracking-[0.15em] text-taupe">
        De nuestro taller
      </p>
      <div className="relative mt-3 aspect-[3/4] w-full max-w-xs overflow-hidden rounded-[3px] border border-arena bg-blanco sm:max-w-sm">
        <Image
          src={FOTOS[index].src}
          alt={FOTOS[index].alt}
          fill
          sizes="(min-width: 640px) 384px, 90vw"
          className="object-cover"
        />

        <button
          type="button"
          onClick={prev}
          aria-label="Foto anterior"
          className="absolute left-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-blanco/80 text-lg leading-none text-negro shadow-sm transition-colors hover:bg-blanco"
        >
          ‹
        </button>
        <button
          type="button"
          onClick={next}
          aria-label="Foto siguiente"
          className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-blanco/80 text-lg leading-none text-negro shadow-sm transition-colors hover:bg-blanco"
        >
          ›
        </button>

        <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1">
          {FOTOS.map((_, i) => (
            <span
              key={i}
              className={`h-1.5 w-1.5 rounded-full ${i === index ? "bg-negro" : "bg-blanco/70"}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
