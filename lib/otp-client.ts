import { getSupabaseClient } from "@/lib/supabase/client";

/**
 * Manda un código de 6 dígitos por mail para identificarse sin contraseña
 * (checkout de invitada). Si el mail no tiene cuenta todavía, se crea una
 * apenas se verifique el código (ver verificarCodigoAcceso).
 */
export async function enviarCodigoAcceso(
  email: string,
  datos?: { nombre?: string; celular?: string }
): Promise<void> {
  const { error } = await getSupabaseClient().auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: true,
      data: datos,
    },
  });
  if (error) throw new Error(error.message);
}

/** Verifica el código de 6 dígitos y abre la sesión. */
export async function verificarCodigoAcceso(email: string, token: string): Promise<void> {
  const { error } = await getSupabaseClient().auth.verifyOtp({
    email,
    token,
    type: "email",
  });
  if (error) throw new Error(error.message);
}
