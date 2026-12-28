import fs from "node:fs/promises";
import path from "node:path";
import { NEGOCIO, OPENING_HOURS, SITE_URL } from "../src/config/negocio.js";
import { PAGE_META } from "../src/config/seo.js";
import { activeVariants } from "../src/lib/variants.js";

/**
 * La carta en el HTML, para quien no ejecuta JavaScript.
 *
 * La app se pinta en el navegador, así que el HTML llegaba con `#root` vacío:
 * Google ejecuta el JavaScript y ve la carta, pero muchos rastreadores de
 * asistentes de IA no, y para ellos no había ni un frappé. En cada build se
 * lee la carta de la API pública y se escribe dentro de `#root`; React la
 * reemplaza al montar.
 *
 * - Mismas reglas que la carta de la página: categorías y productos activos,
 *   con alguna variante activa, y Frostbyte Food primero.
 * - SIN precios: esto es una foto del último build, y un precio cambiado en
 *   el panel quedaría viejo aquí. Los precios salen de la API, en la página.
 * - Con la fecha a la vista: un producto desactivado en el panel sigue aquí
 *   hasta el próximo despliegue, y el texto lo advierte.
 * - Si la API no responde, el build sigue y salen solo los datos del local.
 */

export const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** Categorías con sus productos visibles, en el orden de la carta. */
export function buildMenu(categories, products) {
  const isFood = (category) => category.business_name === "Frostbyte Food";
  return categories
    .filter((category) => category.is_active)
    .sort((a, b) => isFood(b) - isFood(a) || a.display_order - b.display_order)
    .map((category) => ({
      name: category.name,
      description: category.description || "",
      products: products
        .filter((product) => product.category_slug === category.slug && product.is_active !== false && activeVariants(product).length)
        .map(({ name, description, is_coming_soon }) => ({ name, description: description || "", comingSoon: !!is_coming_soon })),
    }))
    .filter((category) => category.products.length);
}

async function getAll(url, signal) {
  const results = [];
  for (let next = url; next; ) {
    const response = await fetch(next, { signal, headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error(`${response.status} en ${next}`);
    const page = await response.json();
    results.push(...page.results);
    next = page.next;
  }
  return results;
}

export async function fetchMenu(apiBase, timeout = 15000) {
  const signal = AbortSignal.timeout(timeout);
  const [categories, products] = await Promise.all([
    getAll(`${apiBase}/categories/?active_only=true`, signal),
    getAll(`${apiBase}/products/?page_size=200`, signal),
  ]);
  return buildMenu(categories, products);
}

const longDate = (date) =>
  new Intl.DateTimeFormat("es-CO", { dateStyle: "long", timeZone: "America/Bogota" }).format(date);

export function renderStatic(menu, date = new Date()) {
  const e = escapeHtml;
  const item = ({ name, description, comingSoon }) =>
    `<li><strong>${e(name)}</strong>${comingSoon ? " (próximamente)" : ""}${description ? `: ${e(description)}` : ""}</li>`;
  const carta = menu.length
    ? `<section><h2>La carta</h2><p>Carta del ${longDate(date)}. La disponibilidad puede cambiar: los productos, tamaños y precios vigentes aparecen al cargar la carta interactiva.</p>${menu
        .map((c) => `<section><h3>${e(c.name)}</h3>${c.description ? `<p>${e(c.description)}</p>` : ""}<ul>${c.products.map(item).join("")}</ul></section>`)
        .join("")}</section>`
    : "";
  return `<div class="estatico"><header><h1>${e(NEGOCIO.name)}</h1><p>Bebidas heladas y comida en ${e(NEGOCIO.city)}, ${e(NEGOCIO.region)}.</p></header><main>${carta}<section><h2>Ubicación y horario</h2><address>${e(NEGOCIO.streetAddress)}, ${e(NEGOCIO.city)}, ${e(NEGOCIO.region)}, ${e(NEGOCIO.country)}</address><ul>${OPENING_HOURS.map(
    ({ days, hours }) => `<li>${e(days)}: ${e(hours)}</li>`
  ).join("")}</ul><p><a href="${e(NEGOCIO.map)}">Ver en Google Maps</a> · <a href="${e(NEGOCIO.whatsapp)}">WhatsApp ${e(NEGOCIO.phoneDisplay)}</a> · <a href="/game">Juegos</a></p></section></main></div>`;
}

export function buildJsonLd(menu) {
  const data = {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    "@id": `${SITE_URL}/`,
    name: NEGOCIO.name,
    description: PAGE_META.home.description,
    url: `${SITE_URL}/`,
    image: `${SITE_URL}/logo.png`,
    logo: { "@type": "ImageObject", url: `${SITE_URL}/logo.png` },
    address: {
      "@type": "PostalAddress",
      streetAddress: NEGOCIO.streetAddress,
      addressLocality: NEGOCIO.city,
      addressRegion: NEGOCIO.region,
      postalCode: "523560",
      addressCountry: "CO",
    },
    geo: { "@type": "GeoCoordinates", latitude: 0.9083229, longitude: -77.7905377 },
    hasMap: NEGOCIO.map,
    telephone: NEGOCIO.phone,
    priceRange: "$$",
    openingHoursSpecification: OPENING_HOURS.map(({ schema }) => ({ "@type": "OpeningHoursSpecification", ...schema })),
    sameAs: ["https://www.instagram.com/frostbyte.col/", "https://www.tiktok.com/@frostbyte.col"],
    areaServed: { "@type": "City", name: NEGOCIO.city, containedInPlace: { "@type": "AdministrativeArea", name: NEGOCIO.region } },
  };
  // Solo categorías: los productos se apagan y se encienden desde el panel sin
  // desplegar, y el dato estructurado no debe contradecir lo que se ve.
  if (menu.length) {
    data.servesCuisine = menu.map(({ name }) => name);
    data.hasMenu = {
      "@type": "Menu",
      name: "Carta Frostbyte",
      url: `${SITE_URL}/#carta`,
      inLanguage: "es-CO",
      hasMenuSection: menu.map(({ name, description }) => ({ "@type": "MenuSection", name, ...(description && { description }) })),
    };
  }
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

const START = "<!--estatico-->";
const END = "<!--/estatico-->";
const between = /<!--estatico-->[\s\S]*?<!--\/estatico-->/g;

function setMeta(html, { title, description, url }) {
  const e = escapeHtml;
  const replace = (source, pattern, value) => {
    if (!pattern.test(source)) throw new Error(`index.html ya no tiene ${pattern}`);
    return source.replace(pattern, (_, before, after) => before + e(value) + after);
  };
  return [
    [/(<title>)[^<]*(<\/title>)/, title],
    [/(<meta\s+name="description"\s+content=")[^"]*(")/, description],
    [/(<link rel="canonical" href=")[^"]*(")/, url],
    [/(<meta\s+property="og:title"\s+content=")[^"]*(")/, title],
    [/(<meta\s+property="og:description"\s+content=")[^"]*(")/, description],
    [/(<meta\s+property="og:url"\s+content=")[^"]*(")/, url],
    [/(<meta\s+name="twitter:title"\s+content=")[^"]*(")/, title],
    [/(<meta\s+name="twitter:description"\s+content=")[^"]*(")/, description],
  ].reduce((out, [pattern, value]) => replace(out, pattern, value), html);
}

export function renderHome(html, menu, apiBase) {
  const origin = /^https?:/.test(apiBase || "") ? new URL(apiBase).origin : null;
  return setMeta(html, PAGE_META.home)
    .replace("<!--preconnect-api-->", () => (origin ? `<link rel="preconnect" href="${escapeHtml(origin)}" crossorigin />` : ""))
    .replace("<!--jsonld-->", () => `${START}<script type="application/ld+json">${buildJsonLd(menu)}</script>${END}`)
    .replace("<!--carta-->", () => `${START}${renderStatic(menu)}${END}`);
}

/** /game: la misma app, con sus metadatos y sin la carta. */
export const renderGame = (homeHtml) => setMeta(homeHtml.replace(between, ""), PAGE_META.game);

export default function cartaEstatica({ apiBase }) {
  let isBuild = false;
  let outDir = "dist";
  let menu = [];
  return {
    name: "frostbyte-carta-estatica",
    configResolved(config) {
      isBuild = config.command === "build";
      outDir = path.resolve(config.root, config.build.outDir);
    },
    async buildStart() {
      // En desarrollo no hace falta: React pinta la carta de una vez.
      if (!isBuild) return;
      try {
        menu = await fetchMenu(apiBase);
        this.info(`carta en el HTML: ${menu.length} categorías, ${menu.reduce((n, c) => n + c.products.length, 0)} productos`);
      } catch (error) {
        this.warn(`la API no respondió (${error.message}): el HTML sale sin la carta, solo con los datos del local`);
      }
    },
    transformIndexHtml: { order: "post", handler: (html) => renderHome(html, menu, apiBase) },
    // Cloudflare Pages sirve game.html en /game antes del fallback de _redirects.
    async closeBundle() {
      if (!isBuild) return;
      const home = await fs.readFile(path.join(outDir, "index.html"), "utf8").catch(() => null);
      if (home) await fs.writeFile(path.join(outDir, "game.html"), renderGame(home));
    },
  };
}
