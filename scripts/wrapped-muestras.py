"""Fragmentos de 30 s de las canciones del Wrapped, del catálogo de Apple Music.

No se descarga ni se aloja ninguna canción: se guarda la dirección del fragmento
oficial y el enlace a la canción, que la página muestra mientras suena.
Correr después de wrapped-datos.py:  python scripts/wrapped-muestras.py 2026
"""
import json
import re
import sys
import unicodedata
import urllib.parse
import urllib.request
from pathlib import Path

YEAR = int(sys.argv[1]) if len(sys.argv) > 1 else 2026
DIR = Path(__file__).resolve().parent.parent / "src/pages/wrapped"
musica = json.loads((DIR / f"datos-{YEAR}.json").read_text())["musica"]


def plain(text):
    text = "".join(c for c in unicodedata.normalize("NFD", text.lower()) if not unicodedata.combining(c))
    return " ".join(re.sub(r"[^a-z0-9 ]", " ", text).split())


def api(path, **params):
    with urllib.request.urlopen(f"https://itunes.apple.com/{path}?{urllib.parse.urlencode(params)}", timeout=20) as r:
        return json.load(r)["results"]


def candidatas(titulo, artista):
    for pais in ("CO", "MX", "US"):
        yield from api("search", term=f"{titulo} {artista}", country=pais, entity="song", limit=50)
    # Hay canciones que la búsqueda no encuentra pero sí están en el catálogo del artista.
    for a in api("search", term=artista, country="US", entity="musicArtist", limit=3):
        if plain(a["artistName"]) == plain(artista):
            yield from api("lookup", id=a["artistId"], entity="song", limit=200, country="US")


def muestra(cancion):
    titulo, artista = cancion["titulo"], cancion["artista"]
    for x in candidatas(titulo, artista):
        if x.get("previewUrl") and plain(x["trackName"]) == plain(titulo) and plain(artista) in plain(x["artistName"]):
            return {"titulo": titulo, "artista": artista, "url": x["previewUrl"], "enlace": x["trackViewUrl"]}
    print("SIN FRAGMENTO:", titulo, "-", artista)
    return None


top = musica["top"]
favoritas = [c for c in musica["artista"]["favoritas"] if c["titulo"] != top[0]["titulo"]] or musica["artista"]["favoritas"]
elegidas = {"primera": musica["primera"], "cancion": top[0], "top-canciones": top[min(1, len(top) - 1)], "artista": favoritas[0]}
if musica["generos"]:
    elegidas["genero"] = musica["generos"][0]["cancion"]
salida = {historia: m for historia, c in elegidas.items() if (m := muestra(c))}
(DIR / f"muestras-{YEAR}.json").write_text(json.dumps(salida, ensure_ascii=False, indent=2) + "\n")
for historia, m in salida.items():
    print(historia, "->", m["titulo"], "-", m["artista"])
