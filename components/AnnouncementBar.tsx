"use client";

import { useEffect, useState } from "react";

const MENSAJES = [
  "Reservá tu alquiler con 50% de seña y retirá el resto al pasar a buscarlo",
  "Devolución de alquileres los lunes — la limpieza corre por nuestra cuenta",
  "Envío gratis en compras de venta desde $5.000, o 10% OFF retirando en el local",
  "Lencería y bikinis Séfora en Môone: venta definitiva, retiro en Punta Carretas",
] as const;

export function AnnouncementBar() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % MENSAJES.length);
    }, 4500);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="flex min-h-7 items-center justify-center bg-chocolate px-4 py-1 text-center text-[9px] font-medium uppercase tracking-wider text-blanco sm:min-h-9 sm:py-0 sm:text-[11px]">
      <span>{MENSAJES[index]}</span>
    </div>
  );
}
