import React from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
  HeroServiceGrid,
  HeroSocial,
  useHeroServices,
} from "@/components/HeroParts";
import { useProductsByCategory } from "@/hooks";
import { activeVariants } from "@/lib/variants";
import { NAVIDAD_CUPS, NAVIDAD_BEST_SELLERS } from "@/components/navidad/cups";
import { mountCup, preloadCup } from "@/components/navidad/cupStage";
import { mountLiquid } from "@/components/navidad/liquid";
import { WrappedPildora } from "@/components/wrapped/WrappedAviso";
import { WRAPPED_ON } from "@/config/wrapped";
import { isLowEnd, isTouch } from "@/components/navidad/device";
import "./liquido.css";

gsap.registerPlugin(useGSAP);

/**
 * Navidad, variante "Líquido" (opción 15 del laboratorio `/navidad-lab/`,
 * elegida el 2026-11-13).
 *
 * El fondo es granizado derretido en movimiento (shader) y toma el color del
 * sabor que está en el vaso; el dedo o el ratón lo arrastran como una gota.
 * En el centro, el granizado con gorro y bufanda, con volumen (foto +
 * profundidad), y detrás su nombre gigante, que entra letra por letra.
 *
 * Fin de año usa esta misma portada con otra `season`.
 *
 * Lo que sale es lo de la carta: los granizados activos que tienen versión
 * navideña en `cups.js`, repartidos entre los más vendidos de frappés,
 * micheladas y cócteles y tres salchipapas (`NAVIDAD_BEST_SELLERS`). Cada uno
 * sale solo si sigue activo, con el nombre y el precio que trae la API. Si las
 * granizadoras fallan, basta con desactivar los granizados en el panel. Pasan
 * solos cada SECONDS segundos; también con las flechas o deslizando el vaso.
 * Los accesos y el bloque de Instagram son los del hero habitual
 * (`HeroParts`): la campaña cambia la escena, no lo que el local ofrece.
 *
 * Rendimiento: el fondo se pinta a media resolución y se degrada solo si el
 * teléfono no puede (ver liquid.js); fondo, vaso y temporizador se detienen
 * fuera de pantalla y con la pestaña oculta. Con movimiento reducido no hay
 * pase automático ni animación: un fotograma quieto y las flechas.
 */

const SECONDS = 6;

/**
 * Lo que cambia entre temporadas. Fin de año (finDeAno/FinDeAnoHero.jsx) trae
 * el suyo, con el fondo de noche y pólvora detrás del vaso.
 */
const NAVIDAD = {
  cups: NAVIDAD_CUPS,
  bestSellers: NAVIDAD_BEST_SELLERS,
  waitingPalette: ["#5a0a12", "#9d0812", "#e3122b"],
  waitingWord: "Navidad",
  loc: "Feliz Navidad · Cumbal, Nariño",
  // Tonos del fondo a partir de los del producto.
  background: (liquid) => liquid,
};

const formatPrice = (value) => `$${Math.round(Number(value)).toLocaleString("es-CO")}`;

function priceLabel(product) {
  const prices = activeVariants(product)
    .map((variant) => Number(variant.price))
    .filter((price) => price > 0);
  if (!prices.length) return null;
  const lowest = Math.min(...prices);
  return prices.length > 1 ? `Desde ${formatPrice(lowest)}` : formatPrice(lowest);
}

/** Abre con un granizado y reparte los demás, parejos, entre los más vendidos. */
function mixFlavors(granizados, bestSellers) {
  if (!granizados.length) return bestSellers;
  const cut = (i) => Math.round((i * bestSellers.length) / granizados.length);
  return granizados.flatMap((flavor, i) => [flavor, ...bestSellers.slice(cut(i), cut(i + 1))]);
}

const Chevron = ({ flip = false }) => (
  <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={flip ? "M6 3l5 5-5 5" : "M10 3L5 8l5 5"} />
  </svg>
);

// Se decide una vez por visita: el aparato no cambia mientras se navega.
const LOW_END = isLowEnd();
const TOUCH = isTouch();

const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const LiquidoHero = ({ season = NAVIDAD }) => {
  const rootRef = React.useRef(null);
  const canvasRef = React.useRef(null);
  const skyRef = React.useRef(null);
  const sky = React.useRef(null);
  const stageRef = React.useRef(null);
  const cupRef = React.useRef(null);
  const tiltRef = React.useRef(null);
  const imgRef = React.useRef(null);
  const shadowRef = React.useRef(null);
  const wordRef = React.useRef(null);
  const barRef = React.useRef(null);
  const liquid = React.useRef(null);
  const cupStage = React.useRef(null);
  const timer = React.useRef(null);
  const halted = React.useRef(false);
  const shown = React.useRef(null);

  const { services, featuredCount, handleAnchorClick } = useHeroServices();
  // Mismas consultas (y caché) que las secciones de la carta: no piden de más.
  const { data: granizados, isLoading: granizadosLoading } = useProductsByCategory("granizados");
  const { data: frappes, isLoading: frappesLoading } = useProductsByCategory("frappes");
  const { data: micheladas, isLoading: micheladasLoading } = useProductsByCategory("micheladas");
  const { data: mocktails, isLoading: mocktailsLoading } = useProductsByCategory("mocktails");
  const { data: salchipapas, isLoading: salchipapasLoading } = useProductsByCategory("salchipapas");

  // Hasta tener todas las categorías no se puede pasar de sabor: si llegaran de
  // a una, la lista se reordenaría mientras alguien los pasa. El primer vaso sí
  // sale antes: siempre es el primer granizado (ver mixFlavors), así que la foto
  // grande de la portada no espera a las otras cuatro consultas.
  const loading = granizadosLoading || frappesLoading || micheladasLoading || mocktailsLoading || salchipapasLoading;

  // La carta manda: activo, no "próximamente", con versión navideña y precio.
  const flavors = React.useMemo(() => {
    const available = (product) => product && product.is_active !== false && !product.is_coming_soon;
    const toFlavor = (cup, product) => ({
      ...cup,
      // En el teléfono baja la versión pequeña del vaso.
      src: TOUCH || LOW_END ? cup.small : cup.src,
      name:
        cup.prefix && !product.name.toLowerCase().startsWith(cup.prefix.split(" ")[0].toLowerCase())
          ? `${cup.prefix} ${product.name}`
          : product.name,
      slug: product.slug,
      price: priceLabel(product),
      anchor: cup.anchor || "#granizados",
      more: cup.more || "Ver todos los granizados",
    });
    const bySlug = new Map(
      [frappes, micheladas, mocktails, salchipapas].flatMap((data) => data?.results || []).map((product) => [product.slug, product])
    );
    const priced = (flavor) => flavor.price;
    const best = season.bestSellers.filter((cup) => available(bySlug.get(cup.slug))).map((cup) => toFlavor(cup, bySlug.get(cup.slug)));
    const iced = (granizados?.results || [])
      .filter((product) => available(product) && season.cups[product.slug])
      .map((product) => toFlavor(season.cups[product.slug], product))
      .filter(priced);
    if (loading) return iced.slice(0, 1);
    return mixFlavors(iced, best.filter(priced));
  }, [loading, granizados, frappes, micheladas, mocktails, salchipapas, season]);

  const [index, setIndex] = React.useState(0);
  const [dir, setDir] = React.useState(1);
  const count = flavors.length;
  const hasGranizados = flavors.some((item) => item.anchor === "#granizados");
  const flavor = count ? flavors[index % count] : null;
  const flavorKey = flavor?.key;

  const go = React.useCallback(
    (step) => {
      if (count < 2) return;
      setDir(step);
      setIndex((current) => (current + step + count) % count);
    },
    [count]
  );

  // ── Fondo líquido: vive todo el tiempo que el hero esté montado.
  React.useEffect(() => {
    const instance = mountLiquid({
      canvas: canvasRef.current,
      area: rootRef.current,
      palette: season.waitingPalette,
      // Gama baja: un solo fotograma, a un tercio de resolución. El movimiento
      // reducido lo atiende el propio fondo.
      still: LOW_END,
      scale: LOW_END ? 0.33 : TOUCH ? 0.4 : 0.5,
      onLost: () => rootRef.current?.classList.add("nv-liq--flat"),
    });
    if (!instance) rootRef.current.classList.add("nv-liq--flat");
    liquid.current = instance;
    return () => {
      instance?.destroy();
      liquid.current = null;
    };
  }, [season]);

  // ── Pólvora, si la temporada la trae. Con movimiento reducido no lanza.
  React.useEffect(() => {
    if (!season.mountFireworks) return undefined;
    const instance = season.mountFireworks({
      canvas: skyRef.current,
      area: rootRef.current,
      stage: stageRef.current,
      colors: season.waitingPalette,
      light: LOW_END,
    });
    instance?.setPaused(true);
    sky.current = instance;
    // Aparte de la portada: su lienzo mide una pantalla y la portada sigue
    // más abajo con las tarjetas de servicios.
    let visible = false;
    const sync = () => instance?.setPaused(!visible || document.hidden);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    io.observe(skyRef.current);
    document.addEventListener("visibilitychange", sync);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
      instance?.destroy();
      sky.current = null;
    };
  }, [season]);

  // ── Vaso con volumen: se monta cuando la carta trae el primer sabor.
  const hasCup = count > 0;
  React.useEffect(() => {
    if (!hasCup) return undefined;
    const first = flavors[index % flavors.length];
    const instance = mountCup({
      root: cupRef.current,
      tilt: tiltRef.current,
      img: imgRef.current,
      shadow: shadowRef.current,
      area: rootRef.current,
      cup: first,
      still: reducedMotion() || LOW_END,
      maxDpr: LOW_END ? 1 : TOUCH ? 1.5 : 2,
    });
    instance.setPaused(halted.current);
    cupStage.current = instance;
    shown.current = first.key;
    return () => {
      instance.destroy();
      cupStage.current = null;
      shown.current = null;
    };
    // Solo al aparecer o desaparecer el vaso; los cambios de sabor van abajo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasCup]);

  // Si la carta cambia y el índice queda fuera, vuelve al primero.
  React.useEffect(() => {
    if (count && index >= count) setIndex(0);
  }, [count, index]);

  // ── Temporizador del pase automático (barra de progreso incluida).
  const restartTimer = React.useCallback(() => {
    timer.current?.kill();
    timer.current = null;
    const bar = barRef.current;
    if (bar) bar.style.transform = "scaleX(0)";
    if (count < 2 || reducedMotion()) return;
    timer.current = gsap.to(bar || {}, {
      scaleX: 1,
      duration: SECONDS,
      ease: "none",
      onComplete: () => go(1),
    });
    if (halted.current) timer.current.pause();
  }, [count, go]);

  // El temporizador va aparte del cambio de vaso: si cambia la cantidad de
  // sabores a mitad de una transición, reiniciarlo no debe cancelarla.
  React.useEffect(() => {
    if (flavorKey) restartTimer();
  }, [flavorKey, restartTimer]);

  // ── Cambio de sabor: color del fondo, vaso y palabra.
  React.useEffect(() => {
    if (!flavor) return undefined;
    liquid.current?.setPalette(season.background(flavor.liquid));
    sky.current?.celebrate(flavor.liquid);

    const word = wordRef.current;
    const animate = !reducedMotion();
    if (word && animate && word.children.length) {
      gsap.fromTo(word.children, { yPercent: 70, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.6, stagger: 0.035, ease: "power3.out", overwrite: true });
    }

    const stage = cupStage.current;
    const cup = cupRef.current;
    if (!stage || !cup || shown.current === flavor.key) return undefined;
    shown.current = flavor.key;
    let alive = true;
    const loaded = preloadCup(flavor).catch(() => null);
    const out = animate
      ? gsap.to(cup, { opacity: 0, xPercent: -7 * dir, duration: 0.2, ease: "power2.in", overwrite: true }).then()
      : Promise.resolve();
    // Pase lo que pase con la carga, el vaso vuelve a verse.
    Promise.all([out, loaded])
      .then(() => (alive ? stage.swap(flavor) : null))
      .catch(() => {})
      .then(() => {
        if (!alive) return;
        if (animate) gsap.fromTo(cup, { opacity: 0, xPercent: 7 * dir }, { opacity: 1, xPercent: 0, duration: 0.45, ease: "power3.out", overwrite: true });
        else gsap.set(cup, { opacity: 1, xPercent: 0 });
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flavorKey]);

  // El siguiente vaso se precarga; aparte, porque la lista completa llega
  // después que el primer sabor.
  React.useEffect(() => {
    if (count > 1) preloadCup(flavors[(index + 1) % count]).catch(() => {});
  }, [flavors, index, count]);

  // ── Detener todo fuera de pantalla y con la pestaña oculta.
  React.useEffect(() => {
    const root = rootRef.current;
    let visible = true;
    const sync = () => {
      const halt = !visible || document.hidden;
      halted.current = halt;
      liquid.current?.setPaused(halt);
      cupStage.current?.setPaused(halt);
      if (halt) timer.current?.pause();
      else timer.current?.resume();
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    io.observe(root);
    document.addEventListener("visibilitychange", sync);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
      timer.current?.kill();
    };
  }, []);

  // ── La palabra gigante ocupa el ancho del escenario sin pasarse de alto.
  React.useLayoutEffect(() => {
    const stage = stageRef.current;
    const word = wordRef.current;
    if (!stage || !word) return undefined;
    const fit = () => {
      word.style.fontSize = "100px";
      const width = word.offsetWidth;
      if (!width) return;
      const size = Math.min((100 * stage.clientWidth * 0.98) / width, stage.clientHeight * 0.62);
      word.style.fontSize = `${size.toFixed(1)}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(stage);
    // Es decorativa: mientras baja su fuente no se ve, en vez de salir con la
    // de respaldo y cambiar de tamaño. `ready` se cumple aunque la fuente falle.
    if (document.fonts?.status === "loading") word.style.visibility = "hidden";
    document.fonts?.ready
      .then(fit)
      .catch(() => {})
      .then(() => {
        word.style.visibility = "";
      });
    return () => ro.disconnect();
  }, [flavor?.word]);

  // ── Entrada del bloque, igual que el hero habitual.
  useGSAP(
    () => {
      if (reducedMotion()) return;
      gsap.set(".hero-reveal", { transition: "none" });
      gsap.from(".hero-reveal", {
        opacity: 0,
        y: 14,
        duration: 0.5,
        stagger: 0.04,
        delay: 0.15,
        ease: "power2.out",
        clearProps: "opacity,transform,transition",
      });
    },
    { scope: rootRef }
  );

  // Deslizar el vaso con el dedo; un toque quieto lanza pólvora.
  const swipe = React.useRef(null);
  const onPointerDown = (event) => {
    swipe.current = event.target.closest("button") ? null : event.clientX;
  };
  const onPointerUp = (event) => {
    if (swipe.current === null) return;
    const dx = event.clientX - swipe.current;
    swipe.current = null;
    if (Math.abs(dx) > 44) go(dx < 0 ? 1 : -1);
    else sky.current?.launchAt(event.clientX, event.clientY);
  };

  // La <img> del vaso solo la cambia cupStage.swap() cuando la foto nueva
  // cargó: si React la reescribiera en cada sabor, una foto fallida dejaría
  // el vaso roto. Aquí solo se pone la primera.
  const firstSrc = React.useRef(null);
  if (!flavor) firstSrc.current = null;
  else if (!firstSrc.current) firstSrc.current = flavor.src;

  const word = flavor?.word ?? season.waitingWord;

  return (
    <section ref={rootRef} className="nv-liq" style={flavor ? { "--nv-flavor": season.background(flavor.liquid)[1] } : undefined}>
      <canvas ref={canvasRef} className="nv-liq__canvas" aria-hidden="true" />
      {season.mountFireworks && <canvas ref={skyRef} className="fa-cielo" aria-hidden="true" />}
      <div className="nv-liq__veil" aria-hidden="true" />

      <div className="nv-liq__content container relative z-10 mx-auto px-5 md:px-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-7 md:gap-10">
          <div className={`nv-liq__top${WRAPPED_ON ? " nv-liq__top--aviso" : ""}`}>
            <div className="hero-reveal nv-liq__head">
              <h1 className="nv-liq__brand">FROSTBYTE</h1>
              <p className="nv-liq__loc">{season.loc}</p>
            </div>

            <WrappedPildora className="nv-liq__aviso hero-reveal" />

            <div
              ref={stageRef}
              className="nv-liq__stage"
              onPointerDown={onPointerDown}
              onPointerUp={onPointerUp}
              onPointerCancel={() => { swipe.current = null; }}
            >
              {season.hint && <p className="fa-toca hidden motion-safe:block">{season.hint}</p>}
              <p className="nv-liq__word" aria-hidden="true">
                {/* Con key: cada palabra es un nodo nuevo. Reutilizarlo contaba
                    como un salto de diseño en cada cambio de sabor. */}
                <span key={word} ref={wordRef}>
                  {[...word].map((letter, i) => (
                    <i key={`${word}-${i}`}>{letter === " " ? "\u00A0" : letter}</i>
                  ))}
                </span>
              </p>

              {flavor && (
                <div className="nv-liq__cupline">
                  <button type="button" className="nv-liq__nav" onClick={() => go(-1)} aria-label="Sabor anterior" disabled={count < 2}>
                    <Chevron />
                  </button>
                  <div ref={cupRef} className="nv-liq__cup">
                    <div ref={shadowRef} className="nv-liq__shadow" />
                    <div ref={tiltRef} className="nv-liq__tilt">
                      <img ref={imgRef} src={firstSrc.current} alt="" draggable="false" decoding="async" />
                    </div>
                  </div>
                  <button type="button" className="nv-liq__nav" onClick={() => go(1)} aria-label="Sabor siguiente" disabled={count < 2}>
                    <Chevron flip />
                  </button>
                </div>
              )}
            </div>

            <div className="hero-reveal nv-liq__info">
              {/* Mientras llega la carta guarda su sitio: sin él, al aparecer
                  empujaba hacia abajo todo lo que sigue. */}
              {!flavor && loading && <div className="nv-liq__flavor nv-liq__flavor--wait" aria-hidden="true" />}
              {flavor && (
                <div className="nv-liq__flavor">
                  <p className="nv-liq__now" aria-live="polite">
                    <span className="nv-liq__name">{flavor.name}</span>
                    <span className="nv-liq__price">{flavor.price}</span>
                  </p>
                  <span className="nv-liq__progress" aria-hidden="true">
                    <b ref={barRef} />
                  </span>
                  <a href={flavor.anchor} onClick={handleAnchorClick} className="nv-liq__more">
                    {flavor.more}
                  </a>
                </div>
              )}
              <p className="nv-liq__tag">
                {hasGranizados
                  ? "Granizados, frappés, cócteles, micheladas, shots y salchipapas en Cumbal, Nariño."
                  : "Frappés, cócteles, micheladas, shots y salchipapas en Cumbal, Nariño."}
              </p>
              <HeroSocial onAnchorClick={handleAnchorClick} />
            </div>
          </div>

          <HeroServiceGrid
            services={services}
            featuredCount={featuredCount}
            onAnchorClick={handleAnchorClick}
          />
        </div>
      </div>
    </section>
  );
};

export default LiquidoHero;
