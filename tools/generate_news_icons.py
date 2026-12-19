"""Génère les badges des news de l'écran de connexion du jeu (static/img/news/*.png).

Le client 1.29 les affiche à gauche de chaque news, sans les redimensionner, dans un cadre de 60 x 26 px
(_ldrImage de UI_LoginNewsItem, modules/core.swf). Dessins originaux. Usage : python3 tools/generate_news_icons.py
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

WIDTH, HEIGHT = 60, 26
SCALE = 4  # dessin en grand puis réduction, pour lisser les bords
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

# catégorie : (texte, couleur haute, couleur basse, bordure)
BADGES = {
    "news": ("NEWS", (139, 190, 58), (76, 120, 22), (46, 78, 10)),
    "maj": ("MAJ", (255, 170, 52), (214, 104, 0), (120, 56, 0)),
    "changelog": ("CHANGELOG", (92, 156, 214), (36, 92, 160), (20, 52, 98)),
}


def badge(text, top, bottom, border):
    big = Image.new("RGBA", (WIDTH * SCALE, HEIGHT * SCALE), (0, 0, 0, 0))
    draw = ImageDraw.Draw(big)
    inset, radius = 1 * SCALE, 6 * SCALE
    box = (inset, inset + SCALE, WIDTH * SCALE - inset - 1, HEIGHT * SCALE - inset - SCALE - 1)
    # dégradé vertical, découpé par un masque arrondi
    gradient = Image.new("RGBA", big.size)
    for y in range(big.size[1]):
        t = min(max((y - box[1]) / (box[3] - box[1]), 0), 1)
        color = tuple(round(top[i] + (bottom[i] - top[i]) * t) for i in range(3)) + (255,)
        ImageDraw.Draw(gradient).line([(0, y), (big.size[0], y)], fill=color)
    mask = Image.new("L", big.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle(box, radius, fill=255)
    big.paste(gradient, (0, 0), mask)
    draw.rounded_rectangle(box, radius, outline=border + (255,), width=SCALE)
    # reflet en haut
    shine = (box[0] + 3 * SCALE, box[1] + 2 * SCALE, box[2] - 3 * SCALE, box[1] + 5 * SCALE)
    draw.rounded_rectangle(shine, 2 * SCALE, fill=(255, 255, 255, 45))

    size = 11 * SCALE
    font = ImageFont.truetype(FONT, size)
    while draw.textlength(text, font=font) > (box[2] - box[0]) - 6 * SCALE:
        size -= SCALE // 2
        font = ImageFont.truetype(FONT, size)
    center = ((box[0] + box[2]) / 2, (box[1] + box[3]) / 2)
    draw.text((center[0], center[1] + SCALE), text, font=font, anchor="mm", fill=border + (255,))
    draw.text(center, text, font=font, anchor="mm", fill=(255, 255, 255, 255))
    return big.resize((WIDTH, HEIGHT), Image.LANCZOS)


def main():
    out = Path(__file__).resolve().parent.parent / "static" / "img" / "news"
    out.mkdir(parents=True, exist_ok=True)
    for name, spec in BADGES.items():
        badge(*spec).save(out / f"{name}.png", optimize=True)
        print(out / f"{name}.png")


if __name__ == "__main__":
    main()
