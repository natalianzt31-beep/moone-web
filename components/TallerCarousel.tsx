"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

// Alterna fotos completas (el resultado puesto) con fotos de manos/detalle
// y videos de sectores del taller, para que el ritmo del carrousel no sea
// monótono — ver /turnos.
const FOTOS = [
  {
    tipo: "foto" as const,
    src: "/images/turnos/clienta-graduacion-verde.jpg",
    alt: "Clienta con vestido verde de graduación confeccionado a medida",
  },
  {
    tipo: "foto" as const,
    src: "/images/turnos/proceso-ajuste-verde.jpg",
    alt: "Nuestra modista ajustando ese mismo vestido verde en el taller",
  },
  {
    tipo: "foto" as const,
    src: "/images/turnos/clienta-blanco-tiara.jpg",
    alt: "Clienta con vestido blanco de fiesta de quince confeccionado a medida",
  },
  {
    tipo: "video" as const,
    src: "/videos/taller-hilos.mp4",
    poster: "/images/turnos/taller-hilos-poster.jpg",
    alt: "Hilos y moldería en nuestro taller",
  },
  {
    tipo: "foto" as const,
    src: "/images/turnos/clienta-beige-volados.jpg",
    alt: "Clienta con vestido beige de volados confeccionado a medida",
  },
  {
    tipo: "video" as const,
    src: "/videos/taller-recorrido.mp4",
    poster: "/images/turnos/taller-recorrido-poster.jpg",
    alt: "Recorrido por nuestro taller: moodboard, telas y ficha de medidas",
  },
  {
    tipo: "foto" as const,
    src: "/images/turnos/clienta-brillos-evento.jpg",
    alt: "Clienta con vestido de brillos confeccionado a medida",
  },
] as const;

/**
 * Mezcla fotos del proceso en el taller con el resultado puesto, para
 * mostrar el trabajo de la modista sin encasillarlo como un carrousel de
 * "testimonios" — ver /turnos.
 */
const DURACION_FOTO_MS = 4000;

export function TallerCarousel() {
  const [index, setIndex] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const actual = FOTOS[index];

  function next() {
    setIndex((i) => (i + 1) % FOTOS.length);
  }

  function prev() {
    setIndex((i) => (i - 1 + FOTOS.length) % FOTOS.length);
  }

  // Avanza solo: una foto se queda un tiempo fijo en pantalla, un video
  // avanza apenas termina de reproducirse una vez (sin loop) — así el
  // carrousel alterna sin que haga falta tocar las flechas.
  useEffect(() => {
    if (actual.tipo === "video") {
      videoRef.current?.play().catch(() => {});
      return;
    }
    const id = setTimeout(next, DURACION_FOTO_MS);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  return (
    <div className="mt-8">
      <div className="relative aspect-[3/4] w-full max-w-xs overflow-hidden rounded-[3px] border border-arena bg-blanco sm:max-w-sm">
        {actual.tipo === "video" ? (
          <video
            ref={videoRef}
            key={actual.src}
            src={actual.src}
            poster={actual.poster}
            autoPlay
            muted
            playsInline
            onEnded={next}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <Image
            src={actual.src}
            alt={actual.alt}
            fill
            sizes="(min-width: 640px) 384px, 90vw"
            className="object-cover"
          />
        )}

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
