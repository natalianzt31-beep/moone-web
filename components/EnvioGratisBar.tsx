import { currencyFormatter, ENVIO_GRATIS_MINIMO } from "@/lib/site-config";

/**
 * Barra de progreso "te falta $X para envío gratis" para el subtotal de
 * venta definitiva del carrito (ver umbral en /faq). Sube la conversión
 * mostrando cuánto falta en vez de solo la condición.
 */
export function EnvioGratisBar({ subtotalVenta }: { subtotalVenta: number }) {
  const falta = Math.max(ENVIO_GRATIS_MINIMO - subtotalVenta, 0);
  const progreso = Math.min((subtotalVenta / ENVIO_GRATIS_MINIMO) * 100, 100);
  const desbloqueado = falta === 0;

  return (
    <div className="rounded-[3px] border border-arena bg-crema p-4">
      <div className="flex items-center gap-2 text-sm text-negro">
        <svg
          viewBox="0 0 24 24"
          width="18"
          height="18"
          aria-hidden="true"
          className="shrink-0 text-chocolate"
        >
          <path
            d="M3 7h10v8H3zM13 10h4l3 3v2h-7z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
            fill="none"
          />
          <circle cx="7.5" cy="17.5" r="1.4" fill="currentColor" />
          <circle cx="16.5" cy="17.5" r="1.4" fill="currentColor" />
        </svg>
        {desbloqueado ? (
          <span className="font-medium">¡Tenés envío gratis! ✓</span>
        ) : (
          <span>
            Te faltan <strong className="font-medium">{currencyFormatter.format(falta)}</strong>{" "}
            para el envío gratis
          </span>
        )}
      </div>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-arena">
        <div
          className="h-full rounded-full bg-negro transition-all duration-500 ease-out"
          style={{ width: `${progreso}%` }}
        />
      </div>
    </div>
  );
}
