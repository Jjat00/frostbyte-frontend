import { isCampaign } from "@/config/campaign";
import { NAVIDAD_MENU_IMAGES } from "./menuImages";
import { nvImg } from "./imageVersion";

/**
 * Foto navideña de un producto para mostrarlo fuera de la carta, o null si la
 * campaña está apagada o el producto no la tiene (entonces va la de siempre).
 */
export const navidadPhoto = (slug) =>
  isCampaign("navidad") && NAVIDAD_MENU_IMAGES.has(slug)
    ? nvImg(`/images/navidad/menu/${slug}.webp`)
    : null;
