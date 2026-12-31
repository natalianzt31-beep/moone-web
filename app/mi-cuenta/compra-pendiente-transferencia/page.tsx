"use client";

import Link from "next/link";
import { Nav } from "@/components/Nav";
import { MiCuentaNav } from "@/components/MiCuentaNav";
import { RequireAuth } from "@/components/RequireAuth";
import { DATOS_TRANSFERENCIA, WHATSAPP_URL } from "@/lib/site-config";

function CompraPendienteContent() {
  return (
    <section className="mx-auto max-w-xl px-4 py-10 sm:px-8 sm:py-16">
      <h1 className="text-xl font-normal tracking-tight text-negro sm:text-2xl">
        Pedido registrado
      </h1>
      <p className="mt-4 text-sm text-chocolate">
        Reservamos la prenda para vos. Hacé la transferencia y avisanos por WhatsApp con el
        comprobante para confirmar la compra.
      </p>

      <div className="mt-6 rounded-[3px] border border-arena bg-blanco p-4 text-sm text-negro sm:p-6">
        <p>Banco: {DATOS_TRANSFERENCIA.banco}</p>
        <p>Cuenta (desde BROU): {DATOS_TRANSFERENCIA.cuenta}</p>
        <p>Cuenta (desde otros bancos): {DATOS_TRANSFERENCIA.cuentaOtrosBancos}</p>
        <p>{DATOS_TRANSFERENCIA.tipoCuenta}</p>
        <p>Titular: {DATOS_TRANSFERENCIA.titular}</p>
      </div>

      <a
        href={WHATSAPP_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-6 flex min-h-11 w-fit items-center justify-center rounded-[3px] bg-negro px-6 text-center text-xs font-medium uppercase tracking-wider text-blanco transition-colors hover:bg-chocolate"
      >
        Avisar por WhatsApp
      </a>

      <Link
        href="/mi-cuenta/historial"
        className="mt-6 flex min-h-11 w-fit items-center text-sm text-negro hover:text-chocolate"
      >
        Ir a mi historial →
      </Link>
    </section>
  );
}

export default function CompraPendienteTransferenciaPage() {
  return (
    <div className="flex flex-1 flex-col bg-marfil">
      <Nav />
      <RequireAuth requireTerminos={false}>
        <MiCuentaNav />
        <main className="flex-1">
          <CompraPendienteContent />
        </main>
      </RequireAuth>
    </div>
  );
}
