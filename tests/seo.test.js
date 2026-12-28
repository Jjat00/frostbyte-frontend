import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { buildJsonLd, buildMenu, renderGame, renderHome, renderStatic } from "../build/cartaEstatica.js";
import { NEGOCIO, OPENING_HOURS } from "../src/config/negocio.js";
import { PAGE_META } from "../src/config/seo.js";

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const on = [{ name: "Único", price: "12000.00", is_active: true }];
const categories = [
  { slug: "frappes", name: "Frappés", description: "Cremosas", is_active: true, display_order: 2, business_name: "Frostbyte" },
  { slug: "granizados", name: "Granizados", description: "", is_active: true, display_order: 1, business_name: "Frostbyte" },
  { slug: "salchipapas", name: "Salchipapas", is_active: true, display_order: 50, business_name: "Frostbyte Food" },
  { slug: "vacia", name: "Vacía", is_active: true, display_order: 3, business_name: "Frostbyte" },
  { slug: "apagada", name: "Apagada", is_active: false, display_order: 4, business_name: "Frostbyte" },
];
const products = [
  { name: "Frappé de Café", description: 'Con <b>"café"</b>', category_slug: "frappes", is_active: true, variants: on },
  { name: "Frappé inactivo", category_slug: "frappes", is_active: false, variants: on },
  { name: "Frappé sin variantes", category_slug: "frappes", is_active: true, variants: [{ is_active: false }] },
  { name: "Granizado", category_slug: "granizados", is_active: true, variants: on },
  { name: "Salchipapa Clásica", category_slug: "salchipapas", is_active: true, variants: on },
  { name: "Oculto", category_slug: "apagada", is_active: true, variants: on },
];
const menu = buildMenu(categories, products);
const home = renderHome(read("index.html"), menu, "https://api.example.com/api/v1");

test("la carta sale con las reglas de la página: activos y comida primero", () => {
  assert.deepEqual(menu.map((c) => c.name), ["Salchipapas", "Granizados", "Frappés"]);
  assert.deepEqual(menu[2].products.map((p) => p.name), ["Frappé de Café"]);
});

test("el HTML trae los frappés dentro de #root, escapados y sin precios", () => {
  const root = home.slice(home.indexOf('<div id="root">'));
  assert.match(root, /<h3>Frappés<\/h3>/);
  assert.match(root, /Frappé de Café<\/strong>: Con &lt;b&gt;&quot;café&quot;&lt;\/b&gt;/);
  assert.doesNotMatch(root, /12000|12\.000/);
  assert.equal(home.match(/<h1/g).length, 1);
  assert.match(home, /<link rel="preconnect" href="https:\/\/api\.example\.com" crossorigin \/>/);
});

test("la carta estática dice de qué día es, en hora de Colombia", () => {
  const html = renderStatic(menu, new Date("2026-12-29T03:00:00Z"));
  assert.match(html, /Carta del 28 de diciembre de 2026\. La disponibilidad puede cambiar/);
});

test("el JSON-LD dice el mismo horario y dirección que se ven", () => {
  const data = JSON.parse(buildJsonLd(menu));
  assert.equal(data.address.streetAddress, NEGOCIO.streetAddress);
  assert.deepEqual(data.hasMenu.hasMenuSection.map((s) => s.name), menu.map((c) => c.name));
  // "2:00 p. m. a 1:00 a. m." contra opens 14:00 / closes 01:00
  const h24 = (text) => text.split(" a ").map((part) => {
    const [, h, m, p] = part.match(/(\d+):(\d+) ([ap])/);
    return `${String((Number(h) % 12) + (p === "p" ? 12 : 0)).padStart(2, "0")}:${m}`;
  });
  OPENING_HOURS.forEach(({ hours, schema }) => assert.deepEqual(h24(hours), [schema.opens, schema.closes]));
  assert.equal(data.openingHoursSpecification.flatMap((o) => o.dayOfWeek).length, 7);
});

test("sin API el HTML sale igual, con los datos del local y sin carta", () => {
  const html = renderHome(read("index.html"), [], undefined);
  assert.match(html, /Cra\. 8 #18-13/);
  assert.doesNotMatch(html, /La carta<\/h2>|hasMenu|rel="preconnect" href=""/);
});

test("/game tiene metadatos propios y no repite la carta", () => {
  const game = renderGame(home);
  assert.ok(game.includes(`<link rel="canonical" href="${PAGE_META.game.url}"`));
  assert.ok(game.includes(`<title>${PAGE_META.game.title}</title>`));
  assert.match(game, /<div id="root"><\/div>/);
  assert.doesNotMatch(game, /ld\+json|Frappés<\/h3>/);
});

test("llms.txt tiene enlaces y coincide con los datos del local", () => {
  const llms = read("public/llms.txt");
  assert.ok((llms.match(/\]\(https:\/\//g) || []).length >= 6);
  [NEGOCIO.streetAddress, NEGOCIO.phoneDisplay, NEGOCIO.map, NEGOCIO.whatsapp].forEach((value) => assert.ok(llms.includes(value), value));
  OPENING_HOURS.forEach(({ days, hours }) => assert.ok(llms.includes(`${days}: ${hours}`), days));
});

test("robots.txt conserva las exclusiones y el sitemap solo lista páginas con metadatos", () => {
  const robots = read("public/robots.txt");
  ["/login", "/home", "/inventario/", "/pedidos/", "/productos/", "/gastos/", "/musica/", "/feedback/", "/juegos-admin"].forEach((path) =>
    assert.ok(robots.includes(`Disallow: ${path}\n`), path)
  );
  const urls = [...read("public/sitemap.xml").matchAll(/<loc>([^<]+)/g)].map((m) => m[1]);
  assert.deepEqual(urls.sort(), Object.values(PAGE_META).map((m) => m.url).sort());
});
