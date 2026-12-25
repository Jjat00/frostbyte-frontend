"""Calcula los números del Frostbyte Wrapped y los deja en src/pages/wrapped/datos-<año>.json.

Solo lee: la sesión de Postgres se abre en modo de solo lectura.
La base sale de la variable DATABASE_URL.

    uv run --no-project --with psycopg2-binary python scripts/wrapped-datos.py 2026

Las cantidades vendidas NO se escriben: el archivo viaja en la página y
cualquiera podría leerlas. De ventas solo salen puestos, horas, días y proporciones.

Dos criterios que cambian los números:
- El día es la noche: lo pedido antes de las 6 a. m. cuenta para el día
  anterior, igual que en las estadísticas de música del panel.
- Las versiones de una misma canción (en vivo, con otros invitados) se suman.
"""
import json
import os
import re
import sys
import unicodedata
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path

import psycopg2

YEAR = int(sys.argv[1]) if len(sys.argv) > 1 else date.today().year
OUT = Path(__file__).resolve().parent.parent / "src/pages/wrapped" / f"datos-{YEAR}.json"

GENEROS = {
    "corridos": "Corridos", "popular": "Popular y despecho", "ranchera": "Ranchera", "vallenato": "Vallenato",
    "salsa": "Salsa", "cumbia": "Cumbia", "reggaeton": "Reggaetón", "bachata": "Bachata y merengue",
    "balada": "Balada", "rock": "Rock y metal", "pop": "Pop", "rap": "Rap", "electronica": "Electrónica", "reggae": "Reggae",
}

db = psycopg2.connect(os.environ["DATABASE_URL"], options="-c TimeZone=America/Bogota -c statement_timeout=30000")
db.set_session(readonly=True)
cur = db.cursor()


def rows(sql, *args):
    cur.execute(sql, args)
    return cur.fetchall()


def plain(text):
    text = unicodedata.normalize("NFD", text or "").encode("ascii", "ignore").decode().lower()
    return re.sub(r"\s+", " ", text).strip()


def main_artist(name):
    for sep in (",", " feat.", " ft.", " x ", " & "):
        name = (name or "").split(sep)[0]
    return name.strip()


def song_key(song, artist):
    return re.sub(r"\s*[\(\[].*?[\)\]]|\s+-\s+.*$", "", plain(song)).strip() + "|" + plain(main_artist(artist))


NIGHT = "({0} - interval '6 hours')"
RANGE = f"{NIGHT.format('o.created_at')} >= %s and {NIGHT.format('o.created_at')} < %s"
span = (f"{YEAR}-01-01", f"{YEAR + 1}-01-01")

ventas = rows(
    f"""select p.slug, p.name, c.slug, i.quantity, o.id, {NIGHT.format('o.created_at')}::date, extract(hour from o.created_at)::int
        from orders_orderitem i join orders_order o on o.id = i.order_id
        join products_productvariant v on v.id = i.product_variant_id
        join products_product p on p.id = v.product_id
        join products_category c on c.id = p.category_id
        where {RANGE} and o.status <> 'cancelled'""", *span)
producto, nombre, categoria_de = Counter(), {}, {}
dia, semana, hora = Counter(), Counter(), Counter()
hora_cat, dia_cat, en_pedido = defaultdict(Counter), defaultdict(Counter), defaultdict(set)
for slug, name, cat, qty, _order, night, h in ventas:
    producto[slug] += qty
    categoria_de[slug] = cat
    hora_cat[cat][h] += qty
    dia_cat[cat][night.isoweekday()] += qty
    en_pedido[_order].add(slug)
    nombre[slug] = re.sub(r"\s+", " ", re.sub(r"[^\w\s,.()áéíóúñÁÉÍÓÚÑ-]", "", name)).strip()
    dia[night] += qty
    semana[night.isoweekday()] += qty
    hora[h] += qty

canciones = rows(
    f"""select o.song_name, o.artist_name, o.spotify_track_image, o.spotify_track_duration_ms,
               o.created_at, {NIGHT.format('o.created_at')}::date
        from music_songrequest o where {RANGE} and o.status <> 'cancelled' order by o.created_at""", *span)
genero_de = dict(rows("select artist_key, genre from music_artistgenre"))
nombre_artista = {plain(n): g for n, g in rows("select artist_name, genre from music_artistgenre")}
cancion, artista, genero, noche, mes_genero = Counter(), Counter(), Counter(), Counter(), defaultdict(Counter)
genero_cancion = {}
titulos, imagenes, artistas = defaultdict(Counter), defaultdict(Counter), defaultdict(Counter)
dias_cancion, canciones_de = defaultdict(set), defaultdict(Counter)
ms = 0
for song, art, image, dur, _at, night in canciones:
    key, who = song_key(song, art), plain(main_artist(art))
    # Los pedidos viejos se escribían a mano: el nombre bueno es el que trae carátula.
    peso = 1000 if image else 1
    artistas[who][main_artist(art)] += peso
    titulos[key][re.sub(r"\s+-\s+.*$", "", song.strip())] += peso
    if image:
        imagenes[key][image] += 1
    cancion[key] += 1
    artista[who] += 1
    canciones_de[who][key] += 1
    noche[night] += 1
    dias_cancion[key].add(night)
    ms += dur or 0
    slug_genero = nombre_artista.get(who) or genero_de.get(who) or "sin_clasificar"
    genero[slug_genero] += 1
    genero_cancion[key] = slug_genero
    if slug_genero in GENEROS:
        mes_genero[night.month][slug_genero] += 1


def best(counter):
    return counter.most_common(1)[0][0] if counter else ""


def card(key):
    return {"titulo": best(titulos[key]), "artista": best(artistas[key.split("|")[1]]), "imagen": best(imagenes[key])}


def song(key, n):
    return {**card(key), "veces": n, "noches": len(dias_cancion[key])}


if not canciones or not {"salchipapas", "granizados"} <= set(categoria_de.values()):
    raise SystemExit(f"Faltan pedidos o canciones de {YEAR}: no hay con qué armar el Wrapped.")
first = canciones[0]
top_artist, top_artist_n = artista.most_common(1)[0]


def item(slug):
    return {"slug": slug, "nombre": nombre[slug]}


def top_of(cat, n=1):
    return [item(s) for s, _ in producto.most_common() if categoria_de[s] == cat][:n]


# Con qué granizado se pide más la salchipapa del año.
salchipapa = top_of("salchipapas")[0]
pareja = Counter(s for order in en_pedido.values() if salchipapa["slug"] in order for s in order if categoria_de[s] == "granizados")
if not pareja:
    raise SystemExit(f"Nadie pidió {salchipapa['nombre']} con granizado en {YEAR}: falta la pareja.")


CATEGORIAS = ["micheladas", "cervezas", "frappes", "mocktails", "shots", "sodas-italianas", "luladas", "vinos", "cuates"]
PICOS = ["granizados", "frappes", "salchipapas", "micheladas", "cervezas"]

cierre = max(max(dia), max(noche))
data = {
    "anio": YEAR,
    "corte": cierre.isoformat(),
    "productos": {
        "distintos": len(producto),
        "top": [item(s) for s, _ in producto.most_common(3)],
        "salchipapa": {**salchipapa, "pareja": item(best(pareja))},
        "campeones": [{"categoria": c, **top_of(c)[0]} for c in CATEGORIAS if top_of(c)],
        "horaPico": sorted(({"categoria": c, "hora": best(hora_cat[c]), **top_of(c)[0]} for c in PICOS if top_of(c)), key=lambda x: x["hora"]),
        "diaPico": {c: best(dia_cat[c]) for c in PICOS if top_of(c)},
    },
    "musica": {
        "pedidas": len(canciones), "distintas": len(cancion), "artistas": len(artista), "minutos": round(ms / 60000),
        "primera": {**card(song_key(first[0], first[1])), "fecha": first[4].isoformat()},
        "top": [song(k, n) for k, n in cancion.most_common(8)],
        "topArtistas": [{"nombre": best(artistas[a]), "veces": n} for a, n in artista.most_common(8)],
        "artista": {"nombre": best(artistas[top_artist]), "veces": top_artist_n, "canciones": len(canciones_de[top_artist]),
                    "favoritas": [card(k) for k, _ in canciones_de[top_artist].most_common(3)]},
        "generos": [{"slug": g, "nombre": GENEROS.get(g, g), "veces": n,
                     "cancion": card(next(k for k, _ in cancion.most_common() if genero_cancion[k] == g))} for g, n in genero.most_common() if g not in ("otros", "sin_clasificar")],
        "sinGenero": genero["otros"] + genero["sin_clasificar"],
        "generoDelMes": [{"mes": m, "slug": best(c), "nombre": GENEROS[best(c)]} for m, c in sorted(mes_genero.items())],
    },
    "momentos": {
        # Proporción frente al día más fuerte, no cantidades.
        "diaSemana": [round(semana[d] / max(semana.values()), 2) for d in range(1, 8)],
        "horaPico": best(hora),
        "mejorDia": max(dia, key=dia.get).isoformat(),
        "diasAbiertos": len(dia),
        "diasDelAnio": (cierre - date(YEAR, 1, 1)).days + 1,
        "mejorNoche": {"fecha": noche.most_common(1)[0][0].isoformat(), "canciones": noche.most_common(1)[0][1]},
    },
}
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
print(OUT)
