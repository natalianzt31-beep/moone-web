"use client";

import { useState, type FormEvent } from "react";
import { getSupabaseClient } from "@/lib/supabase/client";
import { ensureClientRow, updateClientDatos } from "@/lib/supabase/account";
import { enviarCodigoAcceso, verificarCodigoAcceso } from "@/lib/otp-client";

const inputClass =
  "min-h-11 rounded-[3px] border border-taupe bg-blanco px-3 py-2 text-sm text-negro focus:border-negro focus:outline-none";

type Paso = "identificacion" | "codigo";

/**
 * Identificación sin contraseña para finalizar una compra: pide los datos
 * básicos, manda un código de 6 dígitos al mail y, al verificarlo, deja
 * logueada a la clienta (se usa desde /carrito antes de pagar).
 */
export function IdentificacionGuestModal({
  onIdentificada,
  onClose,
}: {
  onIdentificada: (clientId: string) => void;
  onClose: () => void;
}) {
  const [paso, setPaso] = useState<Paso>("identificacion");
  const [nombre, setNombre] = useState("");
  const [documento, setDocumento] = useState("");
  const [email, setEmail] = useState("");
  const [celular, setCelular] = useState("");
  const [codigo, setCodigo] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleEnviarCodigo(e: FormEvent) {
    e.preventDefault();
    if (!nombre.trim() || !documento.trim() || !email.trim() || !celular.trim()) {
      setError("Completá nombre y apellido, documento, mail y celular para continuar.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await enviarCodigoAcceso(email.trim(), { nombre: nombre.trim(), celular: celular.trim() });
      setPaso("codigo");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo enviar el código.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerificarCodigo(e: FormEvent) {
    e.preventDefault();
    if (!codigo.trim()) return;
    setLoading(true);
    setError(null);
    try {
      await verificarCodigoAcceso(email.trim(), codigo.trim());
      const { data } = await getSupabaseClient().auth.getUser();
      if (!data.user) throw new Error("No se pudo verificar la sesión.");
      const clientRow = await ensureClientRow(data.user);
      const actualizado = await updateClientDatos(clientRow.id, {
        nombre: nombre.trim(),
        celular: celular.trim(),
        documento: documento.trim(),
      });
      onIdentificada(actualizado.id);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Código incorrecto o vencido.";
      setError(
        message.includes("duplicate") || message.includes("clients_celular_key")
          ? "Ya existe una cuenta con ese celular. Iniciá sesión con ese mail o usá otro celular."
          : message
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-negro/60 p-4">
      <div className="flex max-h-[90vh] w-full max-w-md flex-col overflow-y-auto rounded-[3px] bg-blanco p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-lg font-normal tracking-tight text-negro sm:text-xl">
            Finalizar compra
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-8 w-8 shrink-0 items-center justify-center text-taupe transition-colors hover:text-chocolate"
          >
            ✕
          </button>
        </div>

        {paso === "identificacion" && (
          <form onSubmit={handleEnviarCodigo} className="mt-4 flex flex-col gap-4">
            <p className="text-sm text-chocolate">
              Para pagar necesitamos estos datos. Te mandamos un código al mail para
              confirmar — no hace falta crear una contraseña.
            </p>
            <label className="flex flex-col gap-1 text-sm text-negro">
              Nombre y apellido
              <input
                type="text"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                className={inputClass}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm text-negro">
              Documento
              <input
                type="text"
                required
                value={documento}
                onChange={(e) => setDocumento(e.target.value)}
                className={inputClass}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm text-negro">
              Mail
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm text-negro">
              Celular
              <input
                type="tel"
                required
                value={celular}
                onChange={(e) => setCelular(e.target.value)}
                placeholder="093 787 376"
                className={inputClass}
              />
            </label>
            {error && <p className="text-sm text-chocolate">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex min-h-11 items-center justify-center rounded-[3px] bg-negro px-6 text-sm font-medium text-blanco transition-colors hover:bg-chocolate disabled:opacity-60"
            >
              {loading ? "Enviando código..." : "Enviar código al mail"}
            </button>
          </form>
        )}

        {paso === "codigo" && (
          <form onSubmit={handleVerificarCodigo} className="mt-4 flex flex-col gap-4">
            <p className="text-sm text-chocolate">
              Te mandamos un código de 6 dígitos a {email}. Revisá también spam.
            </p>
            <label className="flex flex-col gap-1 text-sm text-negro">
              Código
              <input
                type="text"
                inputMode="numeric"
                required
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
                className={inputClass}
                autoFocus
              />
            </label>
            {error && <p className="text-sm text-chocolate">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex min-h-11 items-center justify-center rounded-[3px] bg-negro px-6 text-sm font-medium text-blanco transition-colors hover:bg-chocolate disabled:opacity-60"
            >
              {loading ? "Verificando..." : "Confirmar código"}
            </button>
            <button
              type="button"
              onClick={() => setPaso("identificacion")}
              className="text-xs text-taupe hover:text-chocolate"
            >
              Cambiar mail
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
