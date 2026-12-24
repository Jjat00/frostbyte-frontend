/**
 * Variantes de un producto que el cliente puede ver y pedir.
 *
 * La API publica de productos devuelve TODAS las variantes, tambien las
 * desactivadas en el panel: el listado hace `prefetch_related("variants")`
 * sin filtro y solo el endpoint `/products/<slug>/variants/` filtra por
 * `is_active`. Ese mismo serializer lo usa el panel, que si necesita ver las
 * inactivas para reactivarlas, asi que el filtro vive aqui, en el front, y
 * no en el backend.
 *
 * Toda vista de cara al cliente (carta, domicilios, pedidos) pasa por aqui
 * para que ninguna se olvide y ofrezca un precio que ya no se vende.
 */
export const activeVariants = (product) =>
  (product?.variants || []).filter((v) => v.is_active !== false);

/**
 * "la copa" o "la botella" junto al precio de un vino, o null si no aplica.
 * Sin esto, un vino con un solo precio parece anunciar la botella entera
 * cuando es la copa.
 */
export const wineServing = (product, variant) => {
  if (product?.category_slug !== "vinos") return null;
  const name = String(variant?.name || "").trim().toLowerCase();
  if (name.startsWith("copa")) return "la copa";
  if (name.startsWith("botella")) return "la botella";
  return null;
};
