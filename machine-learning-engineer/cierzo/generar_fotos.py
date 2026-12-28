"""Fotos de cajas sobre una cinta, dibujadas con código: así sabemos la verdad de cada una."""
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

CLASES = ["bien", "golpe", "abierta", "mojada"]
LADO = 160
DATOS = Path("datos")


def cinta(azar, ancho, alto):
    """Fondo: goma gris con ruido, rayas y una luz que cae más de un lado."""
    base = azar.integers(45, 95) + azar.normal(0, 6, (alto, ancho))
    base += 9 * (np.arange(ancho) // azar.integers(14, 26) % 2)
    luz = np.linspace(azar.uniform(0.7, 1), azar.uniform(0.9, 1.25), ancho)
    gris = np.clip(base * luz, 0, 255)
    return Image.fromarray(np.stack([gris, gris, gris * 1.04], -1).clip(0, 255).astype("uint8"))


def caja(azar, clase, lado):
    """Una caja vista desde arriba, sobre fondo transparente."""
    w, h = (lado * azar.uniform(0.62, 0.95, 2)).astype(int)
    tono = np.array([176, 134, 88]) * azar.uniform(0.75, 1.2) + azar.normal(0, 8, 3)
    lienzo = Image.new("RGBA", (lado, lado), (0, 0, 0, 0))
    d = ImageDraw.Draw(lienzo)
    x0, y0 = (lado - w) // 2, (lado - h) // 2
    x1, y1 = x0 + w, y0 + h
    color = tuple(int(c) for c in tono.clip(20, 245))
    d.rectangle([x0, y0, x1, y1], fill=color + (255,))
    grano = azar.normal(0, 5, (lado, lado, 1)).repeat(3, 2)
    rgb = np.asarray(lienzo.convert("RGB")).astype(float) + grano
    lienzo = Image.merge("RGBA", [*Image.fromarray(rgb.clip(0, 255).astype("uint8")).split(), lienzo.split()[3]])
    d = ImageDraw.Draw(lienzo)
    medio, cinta_ancho = (y0 + y1) // 2, max(3, h // 9)
    oscuro = tuple(int(c * 0.35) for c in color)
    if clase == "abierta":                                  # la solapa levantada deja ver el interior
        hueco = int(h * azar.uniform(0.07, 0.2))
        d.polygon([(x0 + 3, medio), (x1 - 3, medio - hueco), (x1 - 3, medio + hueco)], fill=oscuro + (255,))
    else:                                                   # precinto de lado a lado
        d.rectangle([x0, medio - cinta_ancho // 2, x1, medio + cinta_ancho // 2], fill=(205, 190, 150, 255))
    ew, eh = int(w * 0.34), int(h * 0.24)                   # etiqueta blanca con renglones
    ex, ey = x0 + int(azar.integers(4, max(5, w - ew - 4))), y0 + int(azar.integers(3, max(4, h // 2 - eh)))
    d.rectangle([ex, ey, ex + ew, ey + eh], fill=(238, 238, 232, 255))
    for k in range(3):
        d.line([ex + 3, ey + 4 + k * eh // 4, ex + ew - 3 - 4 * k, ey + 4 + k * eh // 4], fill=(60, 60, 60, 255))
    if clase == "golpe":                                    # una esquina hundida, con su sombra
        r = int(min(w, h) * azar.uniform(0.18, 0.36))
        cx, cy = [(x0, y0), (x1, y0), (x0, y1), (x1, y1)][azar.integers(4)]
        sx, sy = (1 if cx == x0 else -1), (1 if cy == y0 else -1)
        d.polygon([(cx, cy), (cx + sx * r, cy), (cx, cy + sy * r)], fill=(0, 0, 0, 0))
        d.line([(cx + sx * r, cy), (cx, cy + sy * r)], fill=oscuro + (255,), width=max(2, lado // 40))
    if clase == "mojada":                                   # mancha oscura de borde irregular
        m = Image.new("L", (lado, lado), 0)
        dm = ImageDraw.Draw(m)
        cx, cy = azar.integers(x0, x1), azar.integers(y0, y1)
        for _ in range(7):
            ox, oy, r = azar.normal(0, lado * 0.08), azar.normal(0, lado * 0.08), lado * azar.uniform(0.07, 0.17)
            dm.ellipse([cx + ox - r, cy + oy - r, cx + ox + r, cy + oy + r], fill=int(azar.integers(80, 135)))
        m = ImageChops.multiply(m.filter(ImageFilter.GaussianBlur(lado / 45)), lienzo.split()[3])
        lienzo.paste(Image.new("RGBA", lienzo.size, (52, 38, 24, 255)), (0, 0), m)
    return lienzo.rotate(float(azar.uniform(0, 360)), Image.Resampling.BILINEAR, expand=True)


def foto(azar, clase):
    """Una caja centrada más o menos, con desenfoque y brillo de cámara barata."""
    f = cinta(azar, LADO, LADO)
    c = caja(azar, clase, int(LADO * azar.uniform(0.6, 0.85)))
    hueco = LADO - c.width
    x, y = (hueco // 2 + azar.integers(-12, 13, 2)).tolist()
    f.paste(c, (x, y), c)
    f = f.filter(ImageFilter.GaussianBlur(float(azar.uniform(0, 1.3))))
    return Image.fromarray((np.asarray(f) * azar.uniform(0.65, 1.25)).clip(0, 255).astype("uint8"))


def escena(azar, cuantas):
    """Varias cajas en una cinta ancha, con el rectángulo de cada una."""
    ancho, alto = 320, 192
    f, rect = cinta(azar, ancho, alto), []
    for _ in range(cuantas * 12):
        if len(rect) == cuantas:
            break
        c = caja(azar, CLASES[azar.integers(4)], int(azar.integers(52, 92)))
        c = c.crop(c.getbbox())
        x, y = int(azar.integers(0, ancho - c.width)), int(azar.integers(0, alto - c.height))
        r = [x, y, x + c.width, y + c.height]
        if all(r[2] < q[0] or r[0] > q[2] or r[3] < q[1] or r[1] > q[3] for q in rect):
            f.paste(c, (x, y), c)
            rect.append(r)
    return f.filter(ImageFilter.GaussianBlur(float(azar.uniform(0, 0.8)))), rect


def main(por_clase=(150, 40, 60), escenas=(160, 40)):
    azar = np.random.default_rng(11)
    for parte, n in zip(("entreno", "validacion", "prueba"), por_clase):
        for clase in CLASES:
            carpeta = DATOS / "fotos" / parte / clase
            carpeta.mkdir(parents=True, exist_ok=True)
            for i in range(n):
                foto(azar, clase).save(carpeta / f"{i:03}.jpg", quality=88)
    for parte, n in zip(("entreno", "prueba"), escenas):
        carpeta = DATOS / "escenas" / parte
        carpeta.mkdir(parents=True, exist_ok=True)
        cajas = {}
        for i in range(n):
            f, cajas[f"{i:03}.jpg"] = escena(azar, int(azar.integers(1, 6)))
            f.save(carpeta / f"{i:03}.jpg", quality=88)
        (carpeta / "cajas.json").write_text(json.dumps(cajas))
    print("fotos:", 4 * sum(por_clase), "· escenas:", sum(escenas))


if __name__ == "__main__":
    main()
