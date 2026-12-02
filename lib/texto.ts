/**
 * Para comparar texto escrito a mano (buscadores) sin que las tildes
 * rompan la coincidencia: "Sofia" debe encontrar "Sofía".
 */
export function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}
