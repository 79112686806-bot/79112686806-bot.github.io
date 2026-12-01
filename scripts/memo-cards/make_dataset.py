# Готовит датасет для LoRA: ваши карточки 1024x1536 + подписи.
import os, re
from PIL import Image

SRC = r"C:\Users\79112\Projects\Sait\Карточки МЕМО\Карточки старые"
DST = r"D:\AI\lora\dataset\10_memo_style"
os.makedirs(DST, exist_ok=True)

def slug(name):
    table = dict(zip("абвгдеёжзийклмнопрстуфхцчшщъыьэюя",
                     ["a","b","v","g","d","e","e","zh","z","i","y","k","l","m","n","o","p","r","s","t","u","f","h","c","ch","sh","sch","","y","","e","yu","ya"]))
    s = "".join(table.get(ch, ch) for ch in name.lower())
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s or "card"

n = 0
for f in sorted(os.listdir(SRC)):
    if not f.lower().endswith(".png"):
        continue
    path = os.path.join(SRC, f)
    im = Image.open(path).convert("RGB")
    im = im.resize((1024, 1536), Image.LANCZOS)
    name = slug(os.path.splitext(f)[0])
    im.save(os.path.join(DST, name + ".png"), "PNG")
    with open(os.path.join(DST, name + ".txt"), "w", encoding="utf-8") as t:
        t.write("memo_style, vintage sepia pencil technical illustration on aged parchment, hand-drawn engineering sketch, cross-hatching, " + name.replace("-", " "))
    n += 1
print("cards:", n)
