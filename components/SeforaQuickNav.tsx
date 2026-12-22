import Link from "next/link";
import { Dancing_Script } from "next/font/google";

const script = Dancing_Script({ subsets: ["latin"], weight: ["700"] });

/**
 * Acceso rápido a Séfora Lencería dentro del hero del home, visible sin
 * bajar (estilo menú de texto compacto, como el de seforalenceria.com).
 */
export function SeforaQuickNav() {
  return (
    <Link
      href="/sefora-lenceria"
      className="group mt-1 flex w-full items-center gap-3 rounded-[3px] border border-arena bg-blanco px-4 py-3 sm:w-auto"
    >
      <span className={`${script.className} text-2xl leading-none text-negro`} aria-hidden="true">
        Séfora
      </span>
      <span className="h-6 w-px bg-arena" aria-hidden="true" />
      <span className="text-xs uppercase tracking-[0.1em] text-chocolate">
        Bikinis · Conjuntos · Bodies
      </span>
      <span className="ml-auto text-xs font-medium uppercase tracking-wider text-negro underline-offset-4 group-hover:underline">
        Ver →
      </span>
    </Link>
  );
}
