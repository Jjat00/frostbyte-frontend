import React from "react";
import { NAVIDAD_CUPS } from "@/components/navidad/cups";
import { FIN_DE_ANO_CUPS } from "@/components/finDeAno/cups";
import { isCampaign } from "@/config/campaign";
import "./saludo.css";

/**
 * Saludo de fin de año de Frostbyte, justo después de la sección del
 * Wrapped (lo pone CampaignBanner): se va solo al apagar la campaña de Navidad
 * o la de fin de año, que lo muestra sin gorros y sin el "Feliz Navidad".
 *
 * Es un <aside> y no un <section> a propósito: los fondos de `.nv-body
 * .fb-section` alternan con :nth-of-type, y una <section> más les correría
 * el color a todas las que siguen.
 */
const FIN_DE_ANO = isCampaign("fin-de-ano");
const VASOS = FIN_DE_ANO
  ? ["limonada-de-cereza", "maracuya", "fresa"].map((slug) => FIN_DE_ANO_CUPS[slug])
  : ["limonada-de-cereza", "granizado-navidad", "granizado-de-mandarina"].map((slug) => NAVIDAD_CUPS[slug]);

export default function SaludoNavidad() {
  return (
    <aside className="nv-saludo" aria-labelledby="nv-saludo-titulo">
      <div className="nv-saludo__caja">
        <div>
          <h2 id="nv-saludo-titulo" className="nv-saludo__titulo">
            {FIN_DE_ANO ? (
              <>Feliz año nuevo <b>2027</b></>
            ) : (
              <>Feliz Navidad <span>y próspero año nuevo <b>2027</b></span></>
            )}
          </h2>
          <p className="nv-saludo__firma">Les desea Frostbyte</p>
        </div>
        <div className="nv-saludo__vasos" aria-hidden="true">
          {VASOS.map((vaso) => (
            <img key={vaso.key} src={vaso.small} alt="" width="444" height="600" loading="lazy" decoding="async" />
          ))}
        </div>
      </div>
    </aside>
  );
}
