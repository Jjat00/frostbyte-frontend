import { useEffect } from "react";
import { PAGE_META } from "@/config/seo";

const setAttr = (selector, attr, value) =>
  document.head.querySelector(selector)?.setAttribute(attr, value);

/**
 * Pone los metadatos de una página pública sobre las etiquetas que ya trae el
 * HTML. No usa react-helmet porque este no reconoce las etiquetas estáticas:
 * añadiría una segunda descripción y una segunda canónica.
 *
 * @param {keyof typeof PAGE_META} page
 * @param {boolean} [enabled] false en vistas que reutilizan la página
 */
export function usePageMeta(page, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    const { title, description, url } = PAGE_META[page];
    document.title = title;
    setAttr('meta[name="description"]', "content", description);
    setAttr('link[rel="canonical"]', "href", url);
    setAttr('meta[property="og:title"]', "content", title);
    setAttr('meta[property="og:description"]', "content", description);
    setAttr('meta[property="og:url"]', "content", url);
  }, [page, enabled]);
}
