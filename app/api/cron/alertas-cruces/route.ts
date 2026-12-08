import { NextResponse } from "next/server";
import { getSupabaseServiceClient } from "@/lib/supabase/serviceClient";
import { enviarYRegistrarAlertaCruces, type CrucePorAlertar } from "@/lib/email/cruces";

/**
 * Disparado por el cron de Vercel (ver vercel.json). Vercel manda
 * Authorization: Bearer $CRON_SECRET en estas llamadas.
 *
 * Avisa por mail los vestidos donde entre la devolución de un alquiler y el
 * retiro siguiente quedan menos de 3 días (o se superponen). Cada par de
 * reservas se avisa una sola vez.
 */
export async function GET(req: Request) {
  const authHeader = req.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const supabase = getSupabaseServiceClient();

  const { data: filas, error } = await supabase.rpc("cv_por_alertar");
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const cruces = (filas ?? []) as CrucePorAlertar[];
  if (cruces.length === 0) {
    return NextResponse.json({ ok: true, avisados: 0 });
  }

  const resultado = await enviarYRegistrarAlertaCruces(cruces);
  if (!resultado.ok) {
    return NextResponse.json({ ok: false, reason: resultado.reason });
  }

  const { data: n, error: errorMarcar } = await supabase.rpc("cv_marcar_alertados", {
    p_anteriores: cruces.map((c) => c.reserva_anterior_id),
    p_siguientes: cruces.map((c) => c.reserva_siguiente_id),
  });
  if (errorMarcar) {
    return NextResponse.json({ error: errorMarcar.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, avisados: n ?? cruces.length });
}
