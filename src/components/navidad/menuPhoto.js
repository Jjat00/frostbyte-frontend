import { isCampaign, photoMenuOn } from "@/config/campaign";
import { FIN_DE_ANO_TILES } from "@/components/finDeAno/menuTiles";
import { NAVIDAD_MENU_IMAGES } from "./menuImages";
import { nvImg } from "./imageVersion";

// Fondos planos de las fotos de Navidad, por turno: los mismos del hero.
const TILES = ["#9d0812", "#073d29", "#f3ece4"];
const NIGHT = "#1b2450";
const FIN_DE_ANO = isCampaign("fin-de-ano");

/**
 * Foto de temporada de un producto de la carta, con el color que va detrás.
 *
 * Navidad: foto con su fondo ya puesto. Fin de año: recorte sin fondo sobre
 * el color del producto, sin accesorios; mientras un producto no
 * tenga la suya, sale la de Navidad. Sin ninguna de las dos, la de siempre,
 * entera, sobre el mismo bloque plano.
 */
export function menuPhoto(product, index = 0) {
  const { slug } = product;
  if (FIN_DE_ANO && FIN_DE_ANO_TILES[slug]) {
    return {
      src: nvImg(`/images/fin-de-ano/${slug}.webp`),
      // 444 × 600: alcanza para la tarjeta; la grande solo baja con la ficha.
      small: nvImg(`/images/fin-de-ano/${slug}-sm.webp`),
      tile: FIN_DE_ANO_TILES[slug],
      className: " nv-card__img--corte",
    };
  }
  if (NAVIDAD_MENU_IMAGES.has(slug)) {
    const src = nvImg(`/images/navidad/menu/${slug}.webp`);
    return {
      src,
      // 320 px para el teléfono (~11 KB), 640 px para pantallas grandes.
      srcSet: `${nvImg(`/images/navidad/menu/${slug}-sm.webp`)} 320w, ${src} 640w`,
      tile: TILES[index % TILES.length],
      className: "",
    };
  }
  return { src: product.image_url, tile: FIN_DE_ANO ? NIGHT : TILES[index % TILES.length], className: " nv-card__img--plain" };
}

/**
 * La misma foto para mostrarla fuera de la carta, o null si no hay campaña con
 * fotos o el producto no tiene la suya (entonces va la de siempre).
 */
export function seasonPhoto(product) {
  const photo = photoMenuOn ? menuPhoto(product) : null;
  return photo && photo.className !== " nv-card__img--plain" ? photo : null;
}
