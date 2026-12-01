# Финальная карточка: картинка из LoRA + ваш пергамент с краями + отступы + подписи.
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps, ImageFilter, ImageChops

W, H = 1024, 1536
ORIG = r"C:\Users\79112\Projects\Sait\Карточки МЕМО\Карточки старые\Оборотная сторона.png"
CLEAN = r"C:\Users\79112\Projects\Sait\media\out\memo\clean-paper2.png"
DRAW = r"C:\Users\79112\Projects\Sait\media\out\memo\lora-rad-1.png"
FONTS = r"C:\Users\79112\Projects\Sait\media\fonts"
OUT = r"C:\Users\79112\Projects\Sait\media\out\memo\radiation-final-lora.png"
INK = (70, 40, 20)
SOFT = (120, 82, 50)


def font(name, size, weight=None):
    f = ImageFont.truetype(f"{FONTS}\\{name}", size)
    if weight is not None:
        try:
            f.set_variation_by_axes([weight])
        except Exception:
            pass
    return f


def text_at(img, xy, s, fnt, color=INK, angle=0.0):
    box = fnt.getbbox(s, anchor="la")
    layer = Image.new("RGBA", (int(box[2] - box[0]) + 80, int(box[3] - box[1]) + 80), (0, 0, 0, 0))
    ImageDraw.Draw(layer).text((-box[0] + 24, -box[1] + 24), s, font=fnt, fill=color + (232,), anchor="la")
    if angle:
        layer = layer.rotate(angle, resample=Image.BICUBIC, expand=True)
    img.alpha_composite(layer, (int(xy[0] - 24), int(xy[1] - 24)))


def arrow(d, p1, p2, fill=SOFT + (160,), width=1, head=9):
    import math
    d.line([p1, p2], fill=fill, width=width)
    ang = math.atan2(p2[1] - p1[1], p2[0] - p1[0])
    for s in (-0.45, 0.45):
        d.line([p2, (p2[0] - head * math.cos(ang + s), p2[1] - head * math.sin(ang + s))], fill=fill, width=width)


def paper(target):
    # основа — ваша карточка; центр под рисунком закрываем куском той же бумаги
    orig = Image.open(ORIG).convert("RGB")
    a = np.array(orig).astype(np.float32)
    yy, xx = np.mgrid[0:H, 0:W]
    dist = np.sqrt((xx - 512) ** 2 + (yy - 780) ** 2)
    ring = (dist > 360) & (dist < 430)
    patch = orig.crop((150, 70, 870, 500)).resize((720, 720), Image.LANCZOS)
    pa = np.array(patch).astype(np.float32)
    shift = a[ring].mean(axis=0) - pa.reshape(-1, 3).mean(axis=0)
    pa = np.clip(pa + shift, 0, 255).astype(np.uint8)
    patch = Image.fromarray(pa, "RGB")
    mask = Image.new("L", (720, 720), 0)
    ImageDraw.Draw(mask).ellipse((6, 6, 714, 714), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(80))
    out = orig.copy()
    out.paste(patch, (512 - 360, 780 - 360), mask)
    arr = np.array(out).astype(np.float32)
    # добиваем остатки красного в зоне эмблемы
    yy2, xx2 = np.mgrid[0:H, 0:W]
    zone = np.sqrt((xx2 - 512) ** 2 + (yy2 - 780) ** 2) < 380
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    red = (r - g > 40) & (r - b > 50) & zone
    arr[red, 0] = 205
    arr[red, 1] = 170
    arr[red, 2] = 120
    arr = np.clip(arr * 1.02, 0, 255)
    return Image.fromarray(arr.astype(np.uint8), "RGB")


def main():
    draw_src = Image.open(DRAW).convert("RGB")
    a = np.array(draw_src).astype(np.float32)
    h, w, _ = a.shape
    # берём тон бумаги у самой рамки (чтобы поле и края совпали)
    o = np.array(Image.open(ORIG).convert("RGB")).astype(np.float32)
    yy0, xx0 = np.mgrid[0:H, 0:W]
    inset0 = np.minimum(np.minimum(xx0 - 58, W - 58 - xx0), np.minimum(yy0 - 58, H - 58 - yy0))
    band0 = (inset0 > 70) & (inset0 < 140)
    paper_mean = o[band0].mean(axis=0)
    print("target paper", np.round(paper_mean).astype(int))

    base = paper(paper_mean).convert("RGBA")

    inner_w = W - 2 * 88
    inner_h = H - 2 * 148
    src = draw_src.resize((inner_w, inner_h), Image.LANCZOS)
    src = src.filter(ImageFilter.UnsharpMask(radius=1.5, percent=110, threshold=3))
    gray = ImageOps.grayscale(src)
    bg = gray.filter(ImageFilter.GaussianBlur(28))
    inkness = ImageChops.subtract(bg, gray)
    alpha = inkness.point(lambda v: max(0, min(235, int(v * 3.3))))
    shade = gray.point(lambda v: max(0, min(16, int((190 - v) * 0.15))))
    alpha = ImageChops.add(alpha, shade)
    fm = Image.new("L", src.size, 0)
    ImageDraw.Draw(fm).rounded_rectangle((6, 6, src.width - 6, src.height - 6), radius=30, fill=255)
    fm = fm.filter(ImageFilter.GaussianBlur(28))
    alpha = ImageChops.multiply(alpha, fm)
    ink = Image.new("RGBA", src.size, INK + (0,))
    ink.putalpha(alpha)
    base.alpha_composite(ink, (88, 148))

    d = ImageDraw.Draw(base)
    text_at(base, (104, 66), "1896", font("Caveat.ttf", 78, 600), INK, -2)
    d.line([(106, 150), (310, 156)], fill=SOFT + (140,), width=1)
    text_at(base, (600, 68), "Becquerel", font("MarckScript.ttf", 44), INK)
    text_at(base, (604, 124), "radioactivitas", font("PTSerif-Italic.ttf", 22), SOFT)

    # размерная линия в нижнем поле
    by = H - 148 + 30
    d.line([(88, by), (936, by)], fill=SOFT + (140,), width=1)
    for x in (88, 936):
        d.line([(x, by - 7), (x, by + 7)], fill=SOFT + (140,), width=1)
    arrow(d, (88, by), (138, by), SOFT + (140,))
    arrow(d, (936, by), (886, by), SOFT + (140,))
    text_at(base, (450, by - 26), "≈ 30 см", font("PTSerif-Italic.ttf", 18), SOFT)
    text_at(base, (88, by + 16), "1 щелчок — 1 частица", font("PTSerif-Italic.ttf", 19), SOFT)
    text_at(base, (830, by + 16), "мкЗв/ч", font("PTSerif-Italic.ttf", 19), SOFT)

    base.convert("RGB").save(OUT)
    print("saved", OUT)


if __name__ == "__main__":
    main()
