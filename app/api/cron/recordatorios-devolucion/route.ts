import { NextResponse } from "next/server";
import { enviarRecordatoriosDeDevolucion } from "@/lib/reservas/recordatorioDevolucion";

/**
 * Disparado por el cron de Vercel (ver vercel.json), solo los lunes —
 * las devoluciones siempre son ese día. Vercel manda
 * Authorization: Bearer $CRON_SECRET en estas llamadas.
 */
export async function GET(req: Request) {
  const authHeader = req.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const resultado = await enviarRecordatoriosDeDevolucion();
  return NextResponse.json(resultado);
}
