"""Compone la música de fondo del Wrapped: original, hecha con síntesis.

Dembow lento en la menor con campanas de hielo, bajo de tuba (guiño a los
corridos) y granizado agitado en la percusión. 16 compases a 92 bpm.
Todo se mezcla en círculo, así que el final empalma con el principio; el archivo
trae un poco de más para que el navegador repita sin corte.
Uso:  uv run --no-project --with numpy python scripts/wrapped-fondo.py  (pide ffmpeg)
"""
import subprocess
from pathlib import Path

import numpy as np

SR, BPM, COMPASES = 44100, 92, 16
PASO = 60 / BPM / 4  # semicorchea
N = round(COMPASES * 16 * PASO * SR)
SOBRA = SR // 2
rng = np.random.default_rng(2026)
OUT = Path(__file__).resolve().parent.parent / "public/audio/wrapped-fondo.mp3"


def hz(midi):
    return 440 * 2 ** ((midi - 69) / 12)


def t(seg):
    return np.arange(int(seg * SR)) / SR


def pista():
    return np.zeros((2, N))


def pon(destino, sonido, paso, vol=1.0, pan=0.0):
    """Suma en círculo: lo que se pasa del final entra por el principio."""
    i = (round(paso * PASO * SR) + np.arange(len(sonido))) % N
    destino[0, i] += sonido * vol * np.cos((pan + 1) * np.pi / 4)
    destino[1, i] += sonido * vol * np.sin((pan + 1) * np.pi / 4)


def filtro(x, bajo=None, alto=None):
    f = np.fft.rfftfreq(x.shape[-1], 1 / SR)
    g = np.ones_like(f)
    if alto:
        g /= np.sqrt(1 + (f / alto) ** 4)
    if bajo:
        g *= (f / bajo) ** 2 / np.sqrt(1 + (f / bajo) ** 4)
    return np.fft.irfft(np.fft.rfft(x) * g, x.shape[-1])


def campana(nota, dur=1.6):
    x, f = t(dur), hz(nota)
    mod = np.sin(2 * np.pi * f * 3.5 * x) * 1.6 * np.exp(-x * 9)
    return (np.sin(2 * np.pi * f * x + mod) * np.exp(-x * 3.6) + 0.18 * np.sin(2 * np.pi * f * 2 * x) * np.exp(-x * 6)) * np.minimum(1, x / 0.002)


def tuba(nota, dur):
    x, f = t(dur), hz(nota)
    onda = sum(np.sin(2 * np.pi * f * k * x) * a for k, a in ((1, 1), (2, 0.5), (3, 0.24), (4, 0.1)))
    return np.tanh(onda * 1.1) * np.minimum(1, x / 0.012) * np.minimum(1, (dur - x) / 0.05) * np.exp(-x * 1.4)


def bombo():
    x = t(0.32)
    return np.sin(2 * np.pi * (46 * x + 95 / 28 * (1 - np.exp(-x * 28)))) * np.exp(-x * 10)


def caja():
    x = t(0.18)
    return filtro(rng.standard_normal(len(x)), 900, 7000) * np.exp(-x * 26) + 0.5 * np.sin(2 * np.pi * 196 * x) * np.exp(-x * 30)


def hielo():
    x = t(0.09)
    return filtro(rng.standard_normal(len(x)), 5500, 13000) * np.exp(-x * 60) * np.minimum(1, x / 0.006)


def cubo():
    x = t(0.5)
    base = rng.uniform(2300, 3100)
    return sum(np.sin(2 * np.pi * base * r * x) * np.exp(-x * d) for r, d in ((1, 16), (1.52, 22), (2.31, 30))) / 3


ACORDES = [(57, 60, 64), (53, 57, 60), (55, 59, 62), (52, 56, 59)] * 4  # Am F G E
BAJOS = [45, 41, 43, 40] * 4
ARPEGIO = [0, 3, 6, 8, 11, 14]
bateria, bajo, campanas, colchon = pista(), pista(), pista(), pista()

for c in range(COMPASES):
    p0, acorde = c * 16, ACORDES[c]
    lleno = c % 8 != 7
    for p in (0, 4, 8, 12) if lleno else (0, 8):
        pon(bateria, bombo(), p0 + p, 0.9)
    for p in (3, 6, 11, 14):
        pon(bateria, caja(), p0 + p, 0.34, 0.08)
    for p in range(16):
        pon(bateria, hielo(), p0 + p + (0.12 if p % 2 else 0), 0.22 if p % 4 == 2 else 0.1, -0.3 if p % 2 else 0.3)
    for p, salto, dur in ((0, 0, 0.42), (6, 7, 0.3), (8, 0, 0.42), (14, 7 if c % 2 else -5, 0.26)):
        pon(bajo, tuba(BAJOS[c] + salto - (12 if BAJOS[c] + salto > 47 else 0), dur), p0 + p, 0.5)
    notas = [n + 12 for n in acorde] + [acorde[0] + 24]
    for i, p in enumerate(ARPEGIO):
        orden = (i * 2 + c) % 4 if c >= 8 else i % 4
        pon(campanas, campana(notas[orden]), p0 + p, 0.3, 0.5 * (-1) ** i)
    if c >= 8:  # segunda vuelta: melodía arriba
        for p, n in (((0, 88), (6, 84), (12, 83)), ((0, 81), (8, 84)), ((0, 83), (6, 79), (12, 81)), ((0, 80), (8, 83)))[c % 4]:
            pon(campanas, campana(n, 2.4), p0 + p, 0.26)
    if c % 4 == 3:
        for p in (10, 12, 13):
            pon(campanas, cubo(), p0 + p, 0.2, rng.uniform(-0.7, 0.7))
    dur = 16 * PASO + 0.6
    x = t(dur)
    env = np.minimum(1, x / 0.6) * np.minimum(1, (dur - x) / 0.6)
    for n in acorde:
        for d, pan in ((-0.07, -0.7), (0.07, 0.7)):
            f = hz(n + d)
            onda = sum(np.sin(2 * np.pi * f * k * x + rng.uniform(0, 6.28)) / k for k in range(1, 7))
            pon(colchon, onda * env, p0, 0.07, pan)

colchon = np.array([filtro(canal, 160, 1500) for canal in colchon])
# Eco a corchea con puntillo y reverberación, también en círculo.
eco = sum(np.roll(campanas[::-1] if k % 2 else campanas, round(3 * k * PASO * SR), axis=1) * 0.42**k for k in (1, 2, 3))
x = t(2.2)
sala = np.zeros((2, N))
sala[:, : len(x)] = rng.standard_normal((2, len(x))) * np.exp(-x * 3.2)
sala /= np.sqrt((sala**2).sum(axis=1, keepdims=True))
envio = campanas * 0.6 + eco * 0.4 + colchon * 0.5 + bateria * 0.05
rever = np.fft.irfft(np.fft.rfft(envio) * np.fft.rfft(sala), N)
rever = np.array([filtro(canal, 250, 6500) for canal in rever])
mezcla = np.tanh((bateria * 0.75 + bajo * 0.8 + campanas * 0.8 + eco * 0.6 + colchon + rever * 0.5) * 0.9)
mezcla *= 0.8 / np.abs(mezcla).max()

largo = np.concatenate([mezcla, mezcla[:, :SOBRA]], axis=1)
OUT.parent.mkdir(parents=True, exist_ok=True)
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-b:a", "112k", str(OUT)],
               input=largo.T.astype("<f4").tobytes(), check=True)
print(OUT, f"bucle de {N / SR:.4f} s")
