"use client";

import { useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";

const RUTAS_OCULTAS = ["/admin", "/turnos"];
const STORAGE_KEY = "placa-horarios-navidad-2026-cerrada-v2";

const ITEMS = [
  {
    icon: (
      <path d="M8 2v3M16 2v3M3.5 9h17M5 5h14a1.5 1.5 0 0 1 1.5 1.5V19a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V6.5A1.5 1.5 0 0 1 5 5Z" />
    ),
    texto: "Atendemos hasta el miércoles",
  },
  {
    icon: <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM9 9l6 6M15 9l-6 6" />,
    texto: "Jueves y viernes: cerrado",
  },
  {
    icon: (
      <path d="M6 7h12l-1 13a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1L6 7ZM9 7V5a3 3 0 0 1 6 0v2" />
    ),
    texto: "Retiros: hasta el miércoles inclusive",
  },
  {
    icon: (
      <path d="M4 9a8 8 0 0 1 14-5M20 15a8 8 0 0 1-14 5M18 4v5h-5M6 20v-5h5" />
    ),
    texto: "Devoluciones: sin falta el lunes",
  },
  {
    icon: (
      <path d="M8 2v3M16 2v3M3.5 9h17M5 5h14a1.5 1.5 0 0 1 1.5 1.5V19a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V6.5A1.5 1.5 0 0 1 5 5ZM9 13.5l2 2 4-4.5" />
    ),
    texto: "Sábado: atendemos con normalidad",
  },
];

function subscribe() {
  return () => {};
}

function getSnapshot() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function getServerSnapshot() {
  return false;
}

/** Placa que avisa los horarios especiales de Navidad y Año Nuevo al ingresar a la web. */
export function HorariosNavidadModal() {
  const pathname = usePathname();
  const yaCerrada = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [cerradaEnSesion, setCerradaEnSesion] = useState(false);

  function cerrar() {
    setCerradaEnSesion(true);
    try {
      window.localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // localStorage no disponible, no es crítico
    }
  }

  const abierta = !yaCerrada && !cerradaEnSesion;

  if (!abierta || RUTAS_OCULTAS.some((ruta) => pathname.startsWith(ruta))) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-negro/60 p-4"
      onClick={cerrar}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex w-full max-w-sm flex-col rounded-[3px] bg-chocolate p-6 text-blanco sm:p-8"
      >
        <button
          type="button"
          onClick={cerrar}
          aria-label="Cerrar"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center text-arena transition-colors hover:text-blanco"
        >
          ✕
        </button>

        <p className="text-center text-xs font-medium uppercase tracking-[0.2em] text-arena">
          Horarios especiales
        </p>
        <h2 className="mt-1 text-center font-serif text-2xl italic text-blanco sm:text-3xl">
          Navidad y Año Nuevo
        </h2>

        <div className="mt-6 flex flex-col divide-y divide-blanco/15 rounded-[3px] bg-blanco/10 px-4">
          {ITEMS.map((item) => (
            <div key={item.texto} className="flex items-center gap-3 py-3.5">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5 shrink-0 text-arena"
                aria-hidden="true"
              >
                {item.icon}
              </svg>
              <span className="text-sm leading-snug text-blanco">{item.texto}</span>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={cerrar}
          className="mt-6 flex min-h-11 items-center justify-center rounded-[3px] bg-blanco px-6 text-sm font-medium text-chocolate transition-colors hover:bg-arena"
        >
          Entendido
        </button>
      </div>
    </div>
  );
}
