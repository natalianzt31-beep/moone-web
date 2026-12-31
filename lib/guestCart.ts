/**
 * Carrito de venta para quien todavía no se identificó (sin login). Se
 * guarda en localStorage como lista de product_id; recién se vuelve un
 * carrito "real" (tabla cart_items) cuando la clienta se identifica con PIN
 * en /carrito (ver IdentificacionGuestModal).
 */
const STORAGE_KEY = "moone_carrito_invitada";

export const GUEST_CART_UPDATED_EVENT = "moone:guest-cart-updated";

function notifyGuestCartUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(GUEST_CART_UPDATED_EVENT));
  }
}

export function getGuestCart(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

function saveGuestCart(ids: string[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  notifyGuestCartUpdated();
}

/** Devuelve true si se agregó, false si ya estaba en el carrito. */
export function addToGuestCart(productId: string): boolean {
  const current = getGuestCart();
  if (current.includes(productId)) return false;
  saveGuestCart([...current, productId]);
  return true;
}

export function removeFromGuestCart(productId: string) {
  saveGuestCart(getGuestCart().filter((id) => id !== productId));
}

export function clearGuestCart() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(STORAGE_KEY);
  notifyGuestCartUpdated();
}
