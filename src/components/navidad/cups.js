/**
 * Versiones navideñas (gorro y bufanda) de los granizados de la carta,
 * por slug del producto.
 *
 * El hero NO decide qué sabores salen: los trae la carta. Solo aparece un
 * producto si está activo en la categoría Granizados Y tiene aquí su versión
 * navideña. Si se desactiva en el panel, desaparece del hero; si se reactiva,
 * vuelve. Un granizado activo sin versión navideña no sale (a 2026-11-13: la
 * Paleta de Drácula, que no tiene foto en la carta).
 *
 * Añadir uno: generar la foto con el vaso liso sobre gris (Codex), componer
 * el sticker real encima (los vasos; las peceras no lo llevan) y exportar
 * color + profundidad al mismo lienzo de 814 × 1100. Scripts en
 * `D:\contenido\frostbyte\navidad-2026\` (gen-hero2.sh, gen-pecera.sh,
 * sticker.py, prep-hero2.py) y nota del vault "Hero de Navidad de Frostbyte".
 *
 * `word`: la palabra gigante del fondo (corta).
 * `liquid`: los tres tonos del fondo líquido (oscuro, medio, claro).
 */

import { nvImg } from "./imageVersion";

const DIR = "/images/navidad";

const cup = (key, word, liquid) => ({
  key,
  word,
  liquid,
  src: nvImg(`${DIR}/${key}.webp`),
  // 444 × 600 (~50 KB en vez de ~180 KB): la que baja el teléfono.
  small: nvImg(`${DIR}/${key}-sm.webp`),
  depth: nvImg(`${DIR}/${key}-depth.webp`),
});

export const NAVIDAD_CUPS = {
  "granizado-de-mandarina": cup("mandarina", "Mandarina", ["#d95a05", "#ff8c1a", "#ffc56b"]),
  "limonada-de-cereza": cup("cereza", "Cereza", ["#9c0718", "#e3122b", "#ff6b75"]),
  "granizado-de-chicle": cup("chicle", "Chicle", ["#0a4f94", "#1f9be6", "#8fdcff"]),
  fresa: cup("frutos-rojos", "Frutos rojos", ["#3a0d52", "#7a2a9c", "#d08af0"]),
  "granizado-sabor-lujuria": cup("lujuria", "Lujuria", ["#4a0a52", "#a3228f", "#f08ad6"]),
  // Desactivado en el panel el 2026-11-14 (lo reemplazó Lujuria); si vuelve, sale solo.
  venom: cup("venom", "Venom", ["#101014", "#3a3b46", "#9a9dab"]),
  "granizado-de-bon-bon-bum": cup("g-granizado-de-bon-bon-bum", "Bon Bon Bum", ["#580403", "#de2625", "#f59b9a"]),
  lulo: cup("g-lulo", "Lulo", ["#4a462d", "#beb782", "#e7e3c9"]),
  maracuya: cup("g-maracuya", "Maracuyá", ["#5c4200", "#e8aa0d", "#fadc90"]),
  "granizado-pink-roos-whisky": cup("g-granizado-pink-roos-whisky", "Pink", ["#59012d", "#e12181", "#f799c8"]),
  "granizado-navidad": cup("g-granizado-navidad", "Navidad", ["#5d2a08", "#ea7c31", "#fbc7a3"]),
  "granizado-exploscion-con-whisky-vodka-y-ron": cup("g-granizado-exploscion-con-whisky-vodka-y-ron", "Explosión", ["#510d18", "#ce3a53", "#eea2af"]),
  "pecera-granizada": cup("pecera", "Pecera", ["#8e0f4a", "#e8366e", "#ffb347"]),
  "pecera-granizado-con-alcohol": cup("pecera-alcohol", "Pecera", ["#6e1230", "#d9481f", "#ffc56b"]),
  // Fuera de la carta a 2026-11-13; si vuelve a activarse, sale solo.
  bluebuerry: cup("blueberry", "Blueberry", ["#33209c", "#6a4df0", "#a99bff"]),
};

/**
 * Lo que sale en el hero mientras no hay granizados (a 2026-12-16 las dos
 * granizadoras están dañadas): los más vendidos de los últimos 90 días de
 * cada categoría, intercalados, y tres salchipapas de Frostbyte Food. Mismo formato que NAVIDAD_CUPS; las fotos son
 * las navideñas de la carta, recortadas al lienzo del hero con
 * `D:\contenido\frostbyte\navidad-2026\frappes\hero.sh`.
 *
 * Para volver a los granizados: `HERO_SOURCE = "granizados"` en LiquidoHero.
 */
const CATEGORY = {
  // `prefix`: va antes del nombre junto al precio si el producto no lo trae
  // ("Oreo" -> "Frappé de Oreo"; "Frappé de Oreo" queda igual).
  frappes: { anchor: "#frappes", more: "Ver todos los frappés", prefix: "Frappé de" },
  micheladas: { anchor: "#micheladas", more: "Ver todas las micheladas" },
  mocktails: { anchor: "#mocktails", more: "Ver todos los cócteles" },
  salchipapas: { anchor: "#salchipapas", more: "Ver las salchipapas" },
};

const pick = (slug, category, key, word, liquid) => ({ slug, category, ...CATEGORY[category], ...cup(key, word, liquid) });

export const NAVIDAD_BEST_SELLERS = [
  pick("cafe", "frappes", "f-cafe", "Café", ["#412411", "#ac6a3f", "#deb9a0"]),
  pick("michelada-budweiser", "micheladas", "f-michelada-budweiser", "Budweiser", ["#5d3a00", "#e9970a", "#fbd38f"]),
  // La copa es transparente y guarda un poco del rojo de su foto: fondo rojo.
  pick("gintonic", "mocktails", "f-gintonic", "Gin tonic", ["#4a0b12", "#b3222f", "#f2a7ae"]),
  pick("salchipapa-criolla-de-carne", "salchipapas", "f-salchipapa-criolla-de-carne", "Criolla", ["#491d04", "#bd5a23", "#e6b093"]),
  pick("oreo", "frappes", "f-oreo", "Oreo", ["#1d120d", "#5a3a2a", "#cdb7a4"]),
  pick("michelada-corona", "micheladas", "f-michelada-corona", "Corona", ["#593405", "#e08f2b", "#f7cf9e"]),
  pick("mojito", "mocktails", "f-mojito", "Mojito", ["#1f3d0a", "#6fb51f", "#d4f08a"]),
  pick("salchipapa-en-vaso", "salchipapas", "f-salchipapa-en-vaso", "En vaso", ["#542108", "#d5652f", "#f1b99e"]),
  pick("brownie", "frappes", "f-brownie", "Brownie", ["#35160c", "#914831", "#d1a395"]),
  pick("michelada-club-colombia", "micheladas", "f-michelada-club-colombia", "Club Colombia", ["#593500", "#e1921e", "#f7d097"]),
  pick("cuba-libre", "mocktails", "f-cuba-libre", "Cuba libre", ["#1e0c06", "#5a2a14", "#d9a27a"]),
  pick("salchipapa-clasica", "salchipapas", "f-salchipapa-clasica", "Clásica", ["#542400", "#d56c1e", "#f1bc95"]),
  pick("fresa-frappe", "frappes", "f-fresa-frappe", "Fresa", ["#541513", "#d54e48", "#f1aeab"]),
  pick("mojito-de-fresa", "mocktails", "f-mojito-de-fresa", "Mojito fresa", ["#571203", "#dc4624", "#f5aa9a"]),
  pick("frappe-de-frutos-rojos", "frappes", "f-frappe-de-frutos-rojos", "Frutos rojos", ["#400206", "#a81c24", "#dc8b8f"]),
  pick("whisky-sunrise", "mocktails", "f-whisky-sunrise", "Sunrise", ["#520e00", "#d12c09", "#ef9a88"]),
];
