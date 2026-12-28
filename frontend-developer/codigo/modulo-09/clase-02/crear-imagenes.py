# Genera las imágenes de prueba: un degradado con ruido que pesa como una foto.
import random
from PIL import Image, ImageDraw, ImageFilter
random.seed(7)

def foto(ancho, alto):
    img = Image.new("RGB", (ancho, alto))
    px = img.load()
    for y in range(alto):
        for x in range(ancho):
            r = int(40 + 120 * x / ancho + random.randint(-18, 18))
            g = int(90 + 100 * y / alto + random.randint(-18, 18))
            b = int(60 + 80 * (x + y) / (ancho + alto) + random.randint(-18, 18))
            px[x, y] = (max(0, min(255, r)), max(0, min(255, g)), max(0, min(255, b)))
    d = ImageDraw.Draw(img)
    for i in range(14):
        cx, cy = random.randint(0, ancho), random.randint(0, alto)
        rad = random.randint(ancho // 14, ancho // 5)
        d.ellipse([cx - rad, cy - rad, cx + rad, cy + rad], outline=(255, 255, 255), width=3)
    return img.filter(ImageFilter.GaussianBlur(0.6))

for ancho, alto in [(640, 360), (1280, 720), (1920, 1080)]:
    img = foto(ancho, alto)
    img.save(f"sitio/img/sala-{ancho}.jpg", quality=82)
    img.save(f"sitio/img/sala-{ancho}.webp", quality=75)
    img.save(f"sitio/img/sala-{ancho}.avif", quality=50)
for i in range(1, 4):
    foto(480, 320).save(f"sitio/img/butacas-{i}.jpg", quality=80)
