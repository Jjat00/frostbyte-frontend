import React from "react";
import { isCampaign, photoMenuOn } from "@/config/campaign";
import CelebrationCardBanner from "@/components/CelebrationCardBanner";
import SaludoNavidad from "@/components/navidad/SaludoNavidad";

/**
 * Banner que la campaña de turno inserta tras el QuickNav y la sección del Wrapped. Sin campaña no
 * renderiza nada, así que la carta queda igual que antes de la temporada.
 */
export default function CampaignBanner() {
  if (isCampaign("amor-amistad")) return <CelebrationCardBanner />;
  if (photoMenuOn) return <SaludoNavidad />;
  return null;
}
