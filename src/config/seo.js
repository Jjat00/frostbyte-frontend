import { SITE_URL } from "./negocio.js";

/**
 * Título, descripción y URL canónica de las páginas públicas del sitemap.
 * El build los escribe en el HTML (build/cartaEstatica.js) y `usePageMeta`
 * los mantiene al navegar dentro de la app: una sola versión para los dos.
 */
export const PAGE_META = {
  home: {
    title: "Frostbyte | Granizados, Cocteles y Bebidas Heladas en Cumbal",
    description:
      "Carta de Frostbyte en Cumbal, Nariño: granizados, frappés, sodas italianas, cocteles, micheladas y salchipapas. Cra. 8 #18-13, abierto todos los días.",
    url: `${SITE_URL}/`,
  },
  game: {
    title: "Frostbyte Play | Juegos para jugar con amigos en Cumbal",
    description:
      "Duelo Frostbyte e Impostor Frostbyte: juegos para jugar con tus amigos mientras esperas tu pedido en Frostbyte, en Cumbal, Nariño.",
    url: `${SITE_URL}/game`,
  },
};
