/**
 * Las historias del Frostbyte Wrapped 2026, en orden.
 *
 * Cada una dice qué relieve y qué paleta usa el fondo, cuánto dura, qué pinta
 * (`Vista`) y qué lleva la imagen de compartir (`tarjeta`). Los números salen
 * de `datos-2026.json`, que escribe `scripts/wrapped-datos.py`: aquí no se
 * escribe ninguna cifra a mano. De las ventas no se dicen cantidades ni
 * ingresos: solo puestos, días, horas y cuántos productos distintos hubo.
 */
import React from "react";
import datos from "./datos-2026.json";

const { productos, musica, momentos } = datos;

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DIAS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
const num = (value) => Math.round(value).toLocaleString("es-CO");

/** "2026-10-31" -> "31 de octubre" (sin pasar por Date: no cambia de zona). */
const fecha = (iso) => `${Number(iso.slice(8, 10))} de ${MESES[Number(iso.slice(5, 7)) - 1]}`;
const hora = (iso) => {
  const h = Number(iso.slice(11, 13));
  return `${h % 12 || 12}:${iso.slice(14, 16)} ${h < 12 ? "a. m." : "p. m."}`;
};

// Fotos sin fondo (los vasos, con el sticker real).
const RECORTES = {
  "mango-biche": "g-mango-biche",
  bluebuerry: "blueberry",
  cereza: "cereza",
  maracuya: "g-maracuya",
  "michelada-budweiser": "f-michelada-budweiser",
  "salchipapa-clasica": "f-salchipapa-clasica",
};
const recorte = (slug, grande = false) => `/images/navidad/${RECORTES[slug]}${grande ? "" : "-sm"}.webp`;
/** Foto de la carta, sobre su bloque de color. */
const foto = (slug) => `/images/navidad/menu/${slug}-sm.webp`;
/** Los granizados no tienen foto con fondo: va el recorte. */
const miniatura = (fila) => (fila.categoria === "granizados" ? recorte(fila.slug) : foto(fila.slug));

/** "Granizado de Blue Berry" -> "Blueberry": en una lista de sabores sobra lo demás. */
const sabor = (nombre) => {
  const corto = nombre.replace(/^Granizado (de |sabor )?/i, "").replace(/blue berry/i, "blueberry");
  return corto.charAt(0).toUpperCase() + corto.slice(1);
};
/** Spotify trae "caperuza" y "ANSIEDAD"; en la lista se leen parejas. */
const titulo = (texto) =>
  texto === texto.toUpperCase() || texto === texto.toLowerCase()
    ? texto.charAt(0).toUpperCase() + texto.slice(1).toLowerCase()
    : texto;

const [primero, segundo] = productos.top;
const { salchipapa } = productos;
const michelada = productos.campeones.find((c) => c.categoria === "micheladas");
const cancion = musica.top[0];
const [genero, genero2] = musica.generos;
const diaFuerte = momentos.diaSemana.indexOf(Math.max(...momentos.diaSemana));
const horaCorta = (h) => `${h % 12 || 12} ${h < 12 ? "a. m." : "p. m."}`;
/** "Salchipapa Clásica" -> "Clásica"; "Gintonic" -> "Gin tonic". */
const corto = (nombre) => nombre.replace(/^(Salchipapa|Michelada|Cuates|Frappé de|Soda italiana|Shot de) /i, "").replace(/^Gintonic$/i, "Gin tonic").replace(/^./, (c) => c.toUpperCase());
const CATEGORIA = { micheladas: "Michelada", cervezas: "Cerveza", frappes: "Frappé", mocktails: "Cóctel", shots: "Shot", "sodas-italianas": "Soda italiana", luladas: "Con lulo", vinos: "Vino", cuates: "Cuates", granizados: "Granizado", salchipapas: "Salchipapa" };
const diasDeMusica = Math.floor(musica.minutos / 1440);
const mezcla = Math.round(((genero.veces + genero2.veces) / musica.pedidas) * 100);

// ── Piezas ────────────────────────────────────────────────────────────────

const quieto = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Número que sube hasta su valor al entrar la historia. */
function Cifra({ valor, className = "wr-cifra" }) {
  const [actual, setActual] = React.useState(() => (quieto() ? valor : 0));
  React.useEffect(() => {
    if (quieto()) return undefined;
    let cuadro = 0;
    const inicio = performance.now();
    const paso = (ahora) => {
      const k = Math.min(1, (ahora - inicio) / 1500);
      setActual(valor * (1 - (1 - k) ** 4));
      if (k < 1) cuadro = requestAnimationFrame(paso);
    };
    cuadro = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(cuadro);
  }, [valor]);
  return (
    <span className={className}>
      <span aria-hidden="true">{num(actual)}</span>
      <span className="sr-only">{num(valor)}</span>
    </span>
  );
}

/** Entra después de la anterior: `i` es el puesto en la fila. */
const Entra = ({ i = 0, as: Tag = "p", className = "", children, ...rest }) => (
  <Tag className={`wr-entra ${className}`} style={{ "--i": i }} {...rest}>{children}</Tag>
);

const Caratula = ({ src, className = "" }) =>
  src ? <img className={`wr-caratula ${className}`} src={src} alt="" crossOrigin="anonymous" draggable="false" /> : <span className={`wr-caratula ${className}`} />;

function Lista({ filas }) {
  return (
    <ol className="wr-lista">
      {filas.map((fila, i) => (
        <li key={fila.texto} className="wr-entra" style={{ "--i": i + 1 }}>
          <b>{i + 1}</b>
          <Caratula src={fila.imagen} />
          <span className="wr-lista__texto">
            <strong>{fila.texto}</strong>
            <small>{fila.nota}</small>
          </span>
        </li>
      ))}
    </ol>
  );
}

// ── Vistas ────────────────────────────────────────────────────────────────

const Portada = () => (
  <div className="wr-portada">
    <h1>
      <span>Frostbyte</span>
      <span>Wrapped</span>
      <span>{datos.anio}</span>
    </h1>
    <p>Lo que Cumbal tomó, comió y cantó este año.</p>
  </div>
);

// Una muestra de toda la carta, no solo de lo más pedido.
const MURO = [
  ["salchipapa-especial-frostbyte", "mojito", "oreo", "corona", "chocolate-caliente", "margarita-de-fresa"],
  ["lulada", "gintonic", "michelada-club-colombia", "salchipapa-en-vaso", "iced-latte", "soda-italiana-de-mango"],
  ["moscow-mule", "malteada-dracula", "cuates-limon", "salchipapa-criolla-de-carne", "blue-long", "cafe"],
];
const Carta = () => (
  <div className="wr-centro">
    <div className="wr-muro" aria-hidden="true">
      {MURO.map((fila, i) => (
        <div key={fila[0]} className={i % 2 ? "wr-muro--reves" : ""}>
          {[...fila, ...fila].map((slug, k) => <img key={`${slug}-${k}`} src={foto(slug)} alt="" draggable="false" />)}
        </div>
      ))}
    </div>
    <Entra i={1}>Este año pasaron por sus mesas</Entra>
    <Entra i={2} as="div"><Cifra valor={productos.distintos} /></Entra>
    <Entra i={3} className="wr-fuerte">productos distintos</Entra>
    <Entra i={5} className="wr-nota">¿Cuántos alcanzaste a probar?</Entra>
  </div>
);

// Uno de cada mundo, y el ganador en la mitad.
const OPCIONES = [michelada, primero, salchipapa];

const Adivina = ({ respuesta, onResponder }) => (
  <div className="wr-centro">
    <Entra>Antes de seguir</Entra>
    <Entra i={1} as="h2" className="wr-titulo">¿Qué fue lo más pedido del año?</Entra>
    <div className="wr-opciones">
      {OPCIONES.map((producto, i) => (
        <button
          key={producto.slug}
          type="button"
          className="wr-opcion wr-entra"
          style={{ "--i": i + 2 }}
          aria-pressed={respuesta === producto.slug}
          onClick={() => onResponder(producto.slug)}
        >
          <img src={recorte(producto.slug)} alt="" draggable="false" />
          {producto.nombre}
        </button>
      ))}
    </div>
  </div>
);

const Ganador = ({ respuesta }) => (
  <div className="wr-pie-foto">
    <img className="wr-vaso wr-entra" src={recorte(primero.slug, true)} alt="" draggable="false" />
    <div className="wr-pie">
      <Entra i={1}>{!respuesta ? "Lo más pedido del año" : respuesta === primero.slug ? "Le atinaste" : "Casi. Lo más pedido fue"}</Entra>
      <Entra i={2} as="h2" className="wr-titulo">{sabor(primero.nombre)}</Entra>
      <Entra i={3} className="wr-nota">El granizado consentido de Cumbal. Le ganó a {sabor(segundo.nombre).toLowerCase()} por un sorbo.</Entra>
    </div>
  </div>
);

const Salchipapa = () => (
  <div className="wr-pie-foto">
    <img className="wr-vaso wr-vaso--plato wr-entra" src={recorte(salchipapa.slug, true)} alt="" draggable="false" />
    <div className="wr-pie">
      <Entra i={1}>La salchipapa del año</Entra>
      <Entra i={2} as="h2" className="wr-titulo wr-titulo--gigante">{corto(salchipapa.nombre)}</Entra>
      <Entra i={3} className="wr-nota">Su pareja favorita: un granizado de {sabor(salchipapa.pareja.nombre).toLowerCase()}.</Entra>
    </div>
  </div>
);

const Campeones = () => (
  <div className="wr-centro">
    <Entra as="h2" className="wr-titulo wr-titulo--chico">Los campeones de la carta</Entra>
    <ul className="wr-campeones">
      {productos.campeones.map((c, i) => (
        <li key={c.slug} className="wr-entra" style={{ "--i": 1 + i * 0.5 }}>
          <img src={foto(c.slug)} alt="" draggable="false" />
          <small>{CATEGORIA[c.categoria]}</small>
          <strong>{corto(c.nombre)}</strong>
        </li>
      ))}
    </ul>
  </div>
);

const Reloj = () => (
  <div className="wr-centro">
    <Entra as="h2" className="wr-titulo wr-titulo--chico">Cada antojo tiene su hora</Entra>
    <ol className="wr-reloj">
      {productos.horaPico.map((fila, i) => (
        <li key={fila.categoria} className="wr-entra" style={{ "--i": i + 1 }}>
          <b>{horaCorta(fila.hora)}</b>
          <img className={fila.categoria === "granizados" ? "wr-reloj__vaso" : ""} src={miniatura(fila)} alt="" draggable="false" />
          <strong>{CATEGORIA[fila.categoria]}</strong>
        </li>
      ))}
    </ol>
  </div>
);

const planes = ["cervezas", "micheladas", "granizados"].map((c) => ({ dia: productos.diaPico[c], texto: CATEGORIA[c].toLowerCase() })).sort((a, b) => a.dia - b.dia);
const Plan = () => (
  <div className="wr-centro wr-centro--izq">
    <Entra>El plan de Cumbal</Entra>
    {planes.map((plan, i) => (
      <Entra key={plan.texto} i={1 + i * 2} as="h2" className="wr-titulo">
        <span className="wr-blanco">{DIAS[plan.dia - 1]}</span> de {plan.texto}
      </Entra>
    ))}
    <Entra i={7} className="wr-nota">Y la salchipapa, el {DIAS[productos.diaPico.salchipapas - 1]}. Alguien tiene que cuidar el estómago.</Entra>
  </div>
);

const Musica = () => (
  <div className="wr-centro">
    <Entra>Y mientras tanto, ustedes pusieron</Entra>
    <Entra i={1} as="div"><Cifra valor={musica.pedidas} /></Entra>
    <Entra i={2} className="wr-fuerte">canciones</Entra>
    <Entra i={4} className="wr-nota">Son {diasDeMusica} días de música sin parar, con {num(musica.artistas)} artistas.</Entra>
  </div>
);

const Primera = () => (
  <div className="wr-pie-foto">
    <Caratula src={musica.primera.imagen} className="wr-caratula--grande wr-entra" />
    <div className="wr-pie">
      <Entra i={1}>La primera del año, el {fecha(musica.primera.fecha)} a las {hora(musica.primera.fecha)}</Entra>
      <Entra i={2} as="h2" className="wr-titulo">{titulo(musica.primera.titulo)}</Entra>
      <Entra i={3} className="wr-nota">{musica.primera.artista}</Entra>
    </div>
  </div>
);

const Cancion = () => (
  <div className="wr-pie-foto">
    <Caratula src={cancion.imagen} className="wr-caratula--grande wr-caratula--pulso wr-entra" />
    <div className="wr-pie">
      <Entra i={1}>La canción más pedida</Entra>
      <Entra i={2} as="h2" className="wr-titulo wr-titulo--gigante">{titulo(cancion.titulo)}</Entra>
      <Entra i={3} className="wr-nota">
        {cancion.artista}. La pidieron {num(cancion.veces)} veces, en {num(cancion.noches)} noches distintas.
      </Entra>
    </div>
  </div>
);

const topCanciones = musica.top.slice(0, 5).map((c) => ({ texto: titulo(c.titulo), nota: `${c.artista}, ${num(c.veces)} veces`, imagen: c.imagen }));
const TopCanciones = () => (
  <div className="wr-centro">
    <Entra as="h2" className="wr-titulo wr-titulo--chico">El top 5 de la rocola</Entra>
    <Lista filas={topCanciones} />
  </div>
);

const Artista = () => (
  <div className="wr-centro">
    <Entra>Artista del año en Frostbyte</Entra>
    <article className="wr-carta">
      <Caratula src={musica.artista.favoritas[musica.artista.favoritas.length - 1].imagen} />
      <h2>{musica.artista.nombre}</h2>
      <dl>
        <div><dt>Pedidas</dt><dd>{num(musica.artista.veces)}</dd></div>
        <div><dt>Canciones distintas</dt><dd>{num(musica.artista.canciones)}</dd></div>
      </dl>
    </article>
    <Entra i={5} className="wr-nota">
      Detrás: {musica.topArtistas.slice(1, 4).map((a) => a.nombre).join(", ")}.
    </Entra>
  </div>
);

const Genero = () => (
  <div className="wr-centro">
    <Entra>El género que más sonó</Entra>
    <Entra i={1} as="h2" className="wr-titulo">{genero.nombre}</Entra>
    <ul className="wr-barras">
      {musica.generos.slice(0, 5).map((g, i) => (
        <li key={g.slug} className="wr-entra" style={{ "--i": i + 2, "--ancho": g.veces / genero.veces }}>
          <span>{g.nombre}</span>
          <b>{num(g.veces)}</b>
          <i aria-hidden="true" />
        </li>
      ))}
    </ul>
  </div>
);

const Momento = () => (
  <div className="wr-centro">
    <Entra>La hora Frostbyte es el</Entra>
    <Entra i={1} as="h2" className="wr-titulo">{DIAS[diaFuerte]} a las {momentos.horaPico % 12 || 12}</Entra>
    <ul className="wr-semana" aria-hidden="true">
      {momentos.diaSemana.map((alto, i) => (
        <li key={DIAS[i]} className={i === diaFuerte ? "wr-semana--max" : ""} style={{ "--alto": alto, "--i": i }}>
          <i />
          <span>{DIAS[i].charAt(0)}</span>
        </li>
      ))}
    </ul>
    <Entra i={5} className="wr-nota">
      Abrimos {momentos.diasAbiertos} de los {momentos.diasDelAnio} días del año. El más movido: {fecha(momentos.mejorDia)}.
    </Entra>
  </div>
);

const generosDelAnio = [...new Set(musica.generoDelMes.map((m) => m.slug))];
const CORTO_GENERO = { popular: "Despecho" };
const Calendario = () => (
  <div className="wr-centro">
    <Entra as="h2" className="wr-titulo wr-titulo--chico">Así sonó cada mes</Entra>
    <ol className="wr-calendario">
      {musica.generoDelMes.map((m, i) => (
        <li key={m.mes} className="wr-entra" data-genero={generosDelAnio.indexOf(m.slug)} style={{ "--i": 1 + i * 0.35 }}>
          <strong>{MESES[m.mes - 1].slice(0, 3)}</strong>
          <span>{CORTO_GENERO[m.slug] || m.nombre}</span>
        </li>
      ))}
    </ol>
    <Entra i={6} className="wr-nota">La noche con más canciones fue la del {fecha(momentos.mejorNoche.fecha)}: {num(momentos.mejorNoche.canciones)} pedidas.</Entra>
  </div>
);

const Estado = () => (
  <div className="wr-centro">
    <Entra>El estado sonoro de Cumbal es</Entra>
    <Entra i={1} as="h2" className="wr-titulo wr-titulo--gigante">Tusa bélica</Entra>
    <Entra i={3} className="wr-nota">
      {mezcla} de cada 100 canciones fueron despecho o corridos. Lloramos, pero con la frente en alto y un granizado en la mano.
    </Entra>
  </div>
);

const Resumen = ({ salida = "/", onCompartir, onRepetir, compartiendo }) => (
  <div className="wr-centro">
    <div className="wr-resumen wr-entra">
      <img src={recorte(primero.slug, true)} alt="" draggable="false" />
      <dl>
        <div><dt>Más pedido</dt><dd>{sabor(primero.nombre)}</dd></div>
        <div><dt>Salchipapa</dt><dd>{corto(salchipapa.nombre)}</dd></div>
        <div><dt>Canción</dt><dd>{titulo(cancion.titulo)}</dd></div>
        <div><dt>Artista</dt><dd>{musica.artista.nombre}</dd></div>
        <div><dt>Género</dt><dd>{genero.nombre}</dd></div>
        <div><dt>Canciones</dt><dd>{num(musica.pedidas)}</dd></div>
      </dl>
    </div>
    <Entra i={2} className="wr-fuerte">Gracias por este año</Entra>
    <div className="wr-acciones">
      <button type="button" className="wr-boton" onClick={onCompartir} disabled={compartiendo}>Compartir</button>
      <button type="button" className="wr-boton wr-boton--hueco" onClick={onRepetir}>Ver otra vez</button>
      <a className="wr-boton wr-boton--hueco" href={salida}>Ver la carta</a>
    </div>
  </div>
);

/**
 * `segundos`: cuánto dura sola. 0 = espera a la persona.
 * `tono`: color del texto (ver wrapped.css). `tarjeta`: imagen de compartir;
 * sin ella la historia no se comparte.
 */
export const HISTORIAS = [
  { id: "portada", relieve: "flujo", paleta: "aurora", tono: "negro", segundos: 0, Vista: Portada },
  {
    id: "carta", relieve: "bordes", paleta: "aurora", tono: "rosa", segundos: 8, Vista: Carta,
    tarjeta: { ojo: "Este año en Frostbyte hubo", grande: num(productos.distintos), detalle: "productos distintos. ¿Cuántos probaste?" },
  },
  { id: "adivina", relieve: "rayos", paleta: "biche", tono: "biche", segundos: 0, Vista: Adivina },
  {
    id: "ganador", relieve: "disco", paleta: "biche", tono: "biche", segundos: 8, Vista: Ganador,
    tarjeta: { ojo: "Lo más pedido del año", grande: sabor(primero.nombre), detalle: "El granizado consentido de Cumbal", imagen: recorte(primero.slug, true) },
  },
  {
    id: "salchipapa", relieve: "eco", paleta: "tusa", tono: "tusa", segundos: 8, Vista: Salchipapa,
    tarjeta: { ojo: "La salchipapa del año", grande: corto(salchipapa.nombre), detalle: `Con granizado de ${sabor(salchipapa.pareja.nombre).toLowerCase()}, por favor`, imagen: recorte(salchipapa.slug, true) },
  },
  {
    id: "campeones", relieve: "bordes", paleta: "hielo", tono: "hielo", segundos: 11, Vista: Campeones,
    tarjeta: { ojo: "Lo más pedido de cada uno", grande: "Los campeones", lista: productos.campeones.slice(0, 7).map((c) => `${CATEGORIA[c.categoria]}: ${corto(c.nombre)}`), desde: null },
  },
  {
    id: "reloj", relieve: "bordes", paleta: "aurora", tono: "rosa", segundos: 10, Vista: Reloj,
    tarjeta: { ojo: "En Frostbyte", grande: "Cada antojo tiene su hora", lista: productos.horaPico.map((f) => `${horaCorta(f.hora)}  ${CATEGORIA[f.categoria]}`), desde: null },
  },
  {
    id: "plan", relieve: "rayos", paleta: "aurora", tono: "rosa", segundos: 9, Vista: Plan,
    tarjeta: { ojo: "Frostbyte Wrapped", grande: "El plan de Cumbal", lista: planes.map((p) => `${DIAS[p.dia - 1].replace(/^./, (c) => c.toUpperCase())} de ${p.texto}`), desde: null },
  },
  {
    id: "momento", relieve: "bordes", paleta: "biche", tono: "biche", segundos: 9, Vista: Momento,
    tarjeta: { ojo: "La hora Frostbyte es el", grande: `${DIAS[diaFuerte]} a las ${momentos.horaPico % 12 || 12}`, detalle: "¿Nos vemos ahí?" },
  },
  {
    id: "musica", relieve: "rayos", paleta: "hielo", tono: "hielo", segundos: 7, Vista: Musica,
    tarjeta: { ojo: "En Frostbyte pedimos", grande: num(musica.pedidas), detalle: `canciones: ${diasDeMusica} días de música sin parar` },
  },
  { id: "primera", relieve: "eco", paleta: "hielo", tono: "hielo", segundos: 14, Vista: Primera },
  {
    id: "cancion", relieve: "disco", paleta: "tusa", tono: "tusa", segundos: 14, Vista: Cancion,
    tarjeta: { ojo: "La canción más pedida", grande: titulo(cancion.titulo), detalle: `${cancion.artista}, ${num(cancion.veces)} veces`, imagen: cancion.imagen },
  },
  {
    id: "top-canciones", relieve: "bordes", paleta: "tusa", tono: "tusa", segundos: 14, Vista: TopCanciones,
    tarjeta: { ojo: "La rocola de Frostbyte", grande: "Top 5", lista: topCanciones.map((f) => f.texto) },
  },
  {
    id: "artista", relieve: "eco", paleta: "aurora", tono: "rosa", segundos: 14, Vista: Artista,
    tarjeta: { ojo: "Artista del año en Frostbyte", grande: musica.artista.nombre, detalle: `${num(musica.artista.veces)} canciones pedidas`, imagen: musica.artista.favoritas[musica.artista.favoritas.length - 1].imagen },
  },
  {
    id: "genero", relieve: "bordes", paleta: "hielo", tono: "hielo", segundos: 14, Vista: Genero,
    tarjeta: { ojo: "El género que más sonó", grande: genero.nombre, lista: musica.generos.slice(1, 5).map((g) => g.nombre), desde: 2 },
  },
  { id: "calendario", relieve: "bordes", paleta: "aurora", tono: "rosa", segundos: 10, Vista: Calendario },
  {
    id: "estado", relieve: "rayos", paleta: "tusa", tono: "tusa", segundos: 9, Vista: Estado,
    tarjeta: { ojo: "El estado sonoro de Cumbal es", grande: "Tusa bélica", detalle: `${mezcla} de cada 100 canciones fueron despecho o corridos` },
  },
  {
    id: "resumen", relieve: "flujo", paleta: "aurora", tono: "blanco", segundos: 0, Vista: Resumen,
    tarjeta: {
      ojo: "Nuestro año", grande: sabor(primero.nombre), imagen: recorte(primero.slug, true),
      lista: [`Salchipapa ${corto(salchipapa.nombre)}`, titulo(cancion.titulo), musica.artista.nombre, genero.nombre, `${num(musica.pedidas)} canciones`], desde: null,
    },
  },
];
