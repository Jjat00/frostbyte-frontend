import React from "react";
import { ChevronLeft, ChevronRight, Share, X } from "lucide-react";
import { Toaster } from "@/components/ui/toaster";
import { useToast } from "@/components/ui/use-toast";
import { isLowEnd } from "@/components/navidad/device";
import { HISTORIAS } from "./historias";
import { montarRelieve } from "./relieve";
import { compartir } from "./compartir";
import "./wrapped.css";

/**
 * Frostbyte Wrapped 2026 (`/wrapped`): el resumen del año en historias
 * verticales, con el lenguaje del Wrapped de Spotify de 2026 (curvas de nivel
 * iridiscentes sobre negro, grano y letra ancha) en los colores de Frostbyte.
 *
 * Se maneja como las historias de Instagram: tocar a la derecha avanza, a la
 * izquierda devuelve, mantener presionado pausa. También con las flechas del
 * teclado. Con movimiento reducido no avanza sola ni se anima.
 */

const ESPERA_PAUSA = 220; // ms: menos que esto es un toque
const LOW_END = isLowEnd();

const WrappedPage = () => {
  const rootRef = React.useRef(null);
  const canvasRef = React.useRef(null);
  const relieve = React.useRef(null);
  const toque = React.useRef(null);
  const [index, setIndex] = React.useState(0);
  const [respuesta, setRespuesta] = React.useState(null);
  const [pausada, setPausada] = React.useState(false);
  const [compartiendo, setCompartiendo] = React.useState(false);
  const [quieto] = React.useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const { toast } = useToast();

  const historia = HISTORIAS[index];
  const { Vista } = historia;
  const avanzaSola = !quieto && historia.segundos > 0;
  const detenida = pausada || compartiendo;

  const ir = React.useCallback((paso) => {
    setIndex((actual) => Math.min(HISTORIAS.length - 1, Math.max(0, actual + paso)));
  }, []);

  React.useEffect(() => {
    const antes = document.title;
    document.title = "Frostbyte Wrapped 2026";
    return () => {
      document.title = antes;
    };
  }, []);

  // ── Fondo.
  React.useEffect(() => {
    const instancia = montarRelieve(canvasRef.current, {
      escena: HISTORIAS[0],
      still: quieto || LOW_END,
      scale: LOW_END ? 0.35 : 0.55,
    });
    relieve.current = instancia;
    if (!instancia) rootRef.current?.classList.add("wr--sin-relieve");
    const alCambiar = () => instancia?.pausar(document.hidden);
    document.addEventListener("visibilitychange", alCambiar);
    return () => {
      document.removeEventListener("visibilitychange", alCambiar);
      instancia?.destruir();
      relieve.current = null;
    };
  }, [quieto]);

  const anterior = React.useRef(0);
  React.useEffect(() => {
    if (anterior.current === index) return;
    anterior.current = index;
    relieve.current?.ir(HISTORIAS[index]);
    // La foto de la siguiente, lista antes de llegar.
    const imagen = HISTORIAS[index + 1]?.tarjeta?.imagen;
    if (imagen) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.src = imagen;
    }
  }, [index]);

  // ── Teclado.
  React.useEffect(() => {
    const alTeclear = (event) => {
      if (event.key === "ArrowRight") ir(1);
      else if (event.key === "ArrowLeft") ir(-1);
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  }, [ir]);

  // ── Toques: corto avanza o devuelve; largo pausa.
  const soltar = () => {
    clearTimeout(toque.current?.timer);
    toque.current = null;
    setPausada(false);
  };
  const alBajar = (event) => {
    if (event.button > 0 || event.target.closest("button, a")) return;
    toque.current = { x: event.clientX, desde: performance.now(), timer: setTimeout(() => setPausada(true), ESPERA_PAUSA) };
  };
  const alSubir = (event) => {
    const inicio = toque.current;
    if (!inicio) return;
    soltar();
    if (performance.now() - inicio.desde > ESPERA_PAUSA) return;
    const caja = event.currentTarget.getBoundingClientRect();
    ir(event.clientX - caja.left < caja.width * 0.3 ? -1 : 1);
  };
  React.useEffect(() => () => clearTimeout(toque.current?.timer), []);

  const responder = (slug) => {
    setRespuesta(slug);
    ir(1);
  };

  const alCompartir = async () => {
    setCompartiendo(true);
    try {
      await compartir({
        id: historia.id,
        tarjeta: historia.tarjeta,
        fondo: relieve.current?.foto(1080, 1920),
        color: getComputedStyle(rootRef.current).getPropertyValue("--wr-tono").trim() || "#ffffff",
      });
    } catch {
      toast({ title: "No se pudo armar la imagen", description: "Inténtalo otra vez.", variant: "destructive" });
    } finally {
      setCompartiendo(false);
    }
  };

  return (
    <main ref={rootRef} className="wr" data-tono={historia.tono} data-relieve={historia.relieve} data-quieta={detenida || undefined}>
      <canvas ref={canvasRef} className="wr-lienzo" aria-hidden="true" />
      <div className="wr-velo" aria-hidden="true" />

      <div className="wr-marco" onPointerDown={alBajar} onPointerUp={alSubir} onPointerCancel={soltar} onPointerLeave={soltar} onContextMenu={(event) => event.preventDefault()}>
        <div className="wr-avance" aria-hidden="true">
          {HISTORIAS.map((item, i) => (
            <span key={item.id} className={i < index ? "wr-avance--lista" : ""}>
              {i === index && (
                <i
                  key={index}
                  className={avanzaSola ? "wr-avance--corre" : "wr-avance--fija"}
                  style={{ animationDuration: `${historia.segundos}s` }}
                  onAnimationEnd={() => ir(1)}
                />
              )}
            </span>
          ))}
        </div>

        <header className="wr-cabeza">
          <a href="/" aria-label="Salir del Wrapped"><X size={22} /></a>
          <img src="/logo.png" alt="Frostbyte" draggable="false" />
          {historia.tarjeta ? (
            <button type="button" onClick={alCompartir} disabled={compartiendo} aria-label="Compartir esta historia"><Share size={20} /></button>
          ) : (
            <span />
          )}
        </header>

        <section key={historia.id} className="wr-historia" aria-live="polite">
          <Vista respuesta={respuesta} onResponder={responder} onCompartir={alCompartir} onRepetir={() => { setRespuesta(null); setIndex(0); }} compartiendo={compartiendo} />
        </section>

        {index === 0 && (
          <button type="button" className="wr-boton wr-empezar" onClick={() => ir(1)}>Empezar</button>
        )}
      </div>

      <button type="button" className="wr-flecha wr-flecha--antes" onClick={() => ir(-1)} disabled={index === 0} aria-label="Historia anterior"><ChevronLeft /></button>
      <button type="button" className="wr-flecha wr-flecha--despues" onClick={() => ir(1)} disabled={index === HISTORIAS.length - 1} aria-label="Historia siguiente"><ChevronRight /></button>
      <Toaster />
    </main>
  );
};

export default WrappedPage;
