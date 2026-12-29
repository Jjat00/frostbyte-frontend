/**
 * Los productos de la portada de fin de año: los mismos de Navidad, con sus
 * palabras y colores, pero sin gorro ni bufanda. Como allá, solo sale lo que
 * esté activo en la carta, y además tenga foto de esta temporada.
 *
 * Fotos en public/images/fin-de-ano/<slug>.webp (más -sm y -depth), hechas con
 * D:\contenido\frostbyte\fin-de-ano-2026\ (gen.py, sticker_auto.py, prep.sh y carta.py).
 */
import { NAVIDAD_CUPS, NAVIDAD_BEST_SELLERS } from "@/components/navidad/cups";
import { nvImg } from "@/components/navidad/imageVersion";
import { FIN_DE_ANO_TILES } from "./menuTiles";

const DIR = "/images/fin-de-ano";

const plain = (slug, cup) => ({
  ...cup,
  key: slug,
  src: nvImg(`${DIR}/${slug}.webp`),
  small: nvImg(`${DIR}/${slug}-sm.webp`),
  depth: nvImg(`${DIR}/${slug}-depth.webp`),
});

// Sin foto de la temporada (menuTiles.js) no entra a la portada.
const hasPhoto = (slug) => slug in FIN_DE_ANO_TILES;

// Granizados que no llegaron a tener versión navideña en la portada.
const NEW_CUPS = {
  cereza: { word: "Cereza", liquid: ["#7d0716", "#d3182f", "#ff7f86"] },
  "granizado-de-chicle-tequila": { word: "Chicle", liquid: ["#0a4f94", "#1f9be6", "#8fdcff"] },
  "granizado-maracumango": { word: "Maracumango", liquid: ["#6e3300", "#f08a12", "#ffcf7a"] },
};

export const FIN_DE_ANO_CUPS = Object.fromEntries(
  Object.entries({ ...NAVIDAD_CUPS, ...NEW_CUPS })
    .filter(([slug]) => hasPhoto(slug))
    .map(([slug, cup]) => [slug, plain(slug, cup)])
);

export const FIN_DE_ANO_BEST_SELLERS = NAVIDAD_BEST_SELLERS.filter((cup) => hasPhoto(cup.slug)).map((cup) => plain(cup.slug, cup));
