import React from "react";
import LiquidoHero from "@/components/navidad/LiquidoHero";
import { FIN_DE_ANO_BEST_SELLERS, FIN_DE_ANO_CUPS } from "./cups";
import { mountFireworks, nightPalette } from "./fireworks";

/**
 * Hero de fin de año (`LIVE_CAMPAIGN = "fin-de-ano"`): la portada Líquido de
 * noche, con pólvora del color de cada producto. Al tocar el cielo se lanza
 * uno. Opción 2, "Pólvora", del laboratorio; elegida el 2026-12-29.
 */
const SEASON = {
  cups: FIN_DE_ANO_CUPS,
  bestSellers: FIN_DE_ANO_BEST_SELLERS,
  waitingPalette: ["#05060f", "#1b2450", "#d99a26"],
  waitingWord: "2026",
  loc: "Fin de año · Cumbal, Nariño",
  background: nightPalette,
  hint: "Toca el cielo para lanzar uno",
  mountFireworks,
};

export default function FinDeAnoHero() {
  return <LiquidoHero season={SEASON} />;
}
