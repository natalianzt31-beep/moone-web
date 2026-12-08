import "server-only";
import { enviarEmail } from "@/lib/email/resend";
import { registrarEnvioEmail } from "@/lib/email/log";
import { EMAIL_CONTACTO } from "@/lib/site-config";
import { absoluteUrl } from "@/lib/site";

/** Mínimo de días que tiene que haber entre una devolución y el retiro siguiente. */
export const DIAS_MINIMOS_ENTRE_ALQUILERES = 3;

export type CrucePorAlertar = {
  reserva_anterior_id: string;
  reserva_siguiente_id: string;
  sku: string;
  talle: string | null;
  color: string | null;
  clienta_anterior: string | null;
  fecha_devolucion: string;
  clienta_siguiente: string | null;
  fecha_retiro_siguiente: string;
  dias_entre: number;
};

function formatFecha(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("es-UY", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function escapeHtml(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function textoDias(dias: number): string {
  if (dias < 0) return "SE SUPERPONEN";
  if (dias === 0) return "Mismo día";
  return `${dias} día(s)`;
}

const td = "padding:8px; border-bottom:1px solid #EFE9DF;";

function filaCruce(c: CrucePorAlertar): string {
  const grave = c.dias_entre <= 0;
  return `
    <tr>
      <td style="${td} white-space:nowrap;">${escapeHtml(c.sku)}</td>
      <td style="${td}">${escapeHtml([c.talle, c.color].filter(Boolean).join(" · "))}</td>
      <td style="${td}">${escapeHtml(c.clienta_anterior ?? "—")}<br><span style="color:#A49587;">devuelve ${formatFecha(c.fecha_devolucion)}</span></td>
      <td style="${td}">${escapeHtml(c.clienta_siguiente ?? "—")}<br><span style="color:#A49587;">retira ${formatFecha(c.fecha_retiro_siguiente)}</span></td>
      <td style="${td} white-space:nowrap; color:${grave ? "#B3261E" : "#171513"}; font-weight:700;">${textoDias(c.dias_entre)}</td>
    </tr>`;
}

export async function enviarAlertaCruces(
  filas: CrucePorAlertar[]
): Promise<{ ok: true; id?: string } | { ok: false; reason: string }> {
  const ordenadas = [...filas].sort(
    (a, b) => a.fecha_retiro_siguiente.localeCompare(b.fecha_retiro_siguiente) || a.dias_entre - b.dias_entre
  );
  const titulo = `Vestidos con menos de ${DIAS_MINIMOS_ENTRE_ALQUILERES} días entre devolución y retiro: ${filas.length}`;

  const html = `
    <div style="font-family: Arial, sans-serif;">
      <h1 style="font-family: Georgia, serif; color:#171513; font-size: 20px; font-weight: 500; margin: 0 0 4px;">
        ${titulo}
      </h1>
      <p style="color:#4A3A31; margin:0;">Revisá si llegan a limpieza y arreglo antes del próximo retiro.</p>
      <table width="100%" cellpadding="0" cellspacing="0" style="margin-top:16px; font-size:14px;">
        <thead>
          <tr style="text-align:left; color:#A49587; font-size:12px; text-transform:uppercase;">
            <th style="padding:8px;">SKU</th>
            <th style="padding:8px;">Talle / color</th>
            <th style="padding:8px;">Devuelve</th>
            <th style="padding:8px;">Retira después</th>
            <th style="padding:8px;">Margen</th>
          </tr>
        </thead>
        <tbody>${ordenadas.map(filaCruce).join("")}</tbody>
      </table>
      <p style="margin-top:20px;"><a href="${absoluteUrl("/admin")}">Abrir el panel</a></p>
    </div>
  `.trim();

  return enviarEmail({ to: EMAIL_CONTACTO, subject: titulo, html });
}

/** Envía el resumen y registra un email_log por cada reserva siguiente incluida. */
export async function enviarYRegistrarAlertaCruces(
  filas: CrucePorAlertar[]
): Promise<{ ok: true } | { ok: false; reason: string }> {
  const resultado = await enviarAlertaCruces(filas);
  await Promise.all(
    filas.map((c) =>
      registrarEnvioEmail({
        tipo: "alerta_cruce_vestido",
        destinatario: EMAIL_CONTACTO,
        reservationId: c.reserva_siguiente_id,
        resultado,
      })
    )
  );
  return resultado.ok ? { ok: true } : resultado;
}
