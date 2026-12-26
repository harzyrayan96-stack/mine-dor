"""Détourage + fond noir doré mat pour les 23 photos uniques (sortie 206 px, sans agrandissement).
Usage: python vitrine.py <dossier_source> <dossier_sortie_projet> <dossier_planches>"""
import sys, pathlib
from PIL import Image, ImageDraw, ImageFilter
from rembg import remove, new_session
import numpy as np

INCRUSTER = {"bracelet-riviere-fin", "boucles-franges", "bracelet-riviere-coussin"}  # fond visible entre les maillons
SAT_MIN = 0.22      # seules les couleurs de fond saturées (violet, rouge, rose) sont incrustées
DIST_MAX = 34.0     # distance RGB maximale à une couleur de fond échantillonnée

def retirer_rouge(img, mask):
    """Collier de perles : retire le buste rouge vif (perles crème nettement moins saturées)."""
    rgb = np.asarray(img, dtype=np.float32); a = np.asarray(mask, dtype=np.float32) / 255
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mx = rgb.max(axis=2); mn = rgb.min(axis=2); sat = (mx - mn) / np.maximum(mx, 1)
    rouge = (r >= mx) & (sat > 0.45) & (g < r * 0.6)
    return Image.fromarray((np.where(rouge, 0, a) * 255).astype(np.uint8), "L")

def incruster(img, mask):
    """Rend transparent ce qui ressemble au fond d'origine, y compris à l'intérieur des bijoux en boucle."""
    rgb = np.asarray(img, dtype=np.float32); a = np.asarray(mask, dtype=np.float32) / 255
    fond = rgb[a < 0.08]
    if len(fond) < 50: return mask
    fond = fond[np.random.default_rng(0).choice(len(fond), size=min(400, len(fond)), replace=False)]
    mx = rgb.max(axis=2); mn = rgb.min(axis=2); sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1), 0)
    dist = np.min(np.linalg.norm(rgb[:, :, None, :] - fond[None, None, :, :], axis=3), axis=2)
    proche = (dist < DIST_MAX) & (sat > SAT_MIN)
    a = np.where(proche, 0, a)
    return Image.fromarray((a * 255).astype(np.uint8), "L")

SLUGS = {  # "id1_id2" du nom Facebook -> slug
 "48363381_125554358387742":"boucles-franges", "892411595_1801878057422022":"bracelet-riviere-coussin",
 "892558616_1801877960755365":"boucles-dorees-pendantes", "892558616_1801878074088687":"parure-epis",
 "893499539_1801878400755321":"bracelet-riviere-fin", "893953242_1801878077422020":"boucles-pierre-bleue",
 "894503037_1801877917422036":"collier-perles", "894976097_1801878050755356":"bracelet-trois-rangs",
 "895024847_1801878200755341":"boucles-dorees-pierre-verte", "895362226_1801878120755349":"bague-pierre-sombre",
 "895543197_1801878280755333":"parure-gouttes", "895791846_1801878390755322":"boucles-bague-turquoise",
 "896155461_1801878150755346":"creoles-turquoise", "896201206_1801878007422027":"jonc-dore",
 "896835125_1801877257422102":"pendentif-orne", "896835152_1801877967422031":"bague-pierre-bleue",
 "897342322_1801877184088776":"manchette-doree", "897342351_1801878470755314":"ensemble-solitaire",
 "897479258_1801878090755352":"montre-noire", "897507991_1801878304088664":"boucles-gouttes-dorees",
 "897670998_1801878397421988":"parure-doree", "897774171_1801877824088712":"jonc-fin-serti",
 "898081076_1801878200755341":"bague-fleur", "898081076_1801877920755369":"bague-fleur",
}
SIZE = 206
# Zones (x0, y0, x1, y1) hors bijou où le masque garde une rose décorative : effacées.
ERASE = {
 "bracelet-riviere-coussin": [(0, 0, 206, 100)], "bracelet-trois-rangs": [(0, 0, 206, 117)],
 "parure-epis": [(55, 0, 145, 63)], "parure-gouttes": [(120, 0, 206, 52), (178, 0, 206, 72)],
 "creoles-turquoise": [(0, 125, 100, 206)], "jonc-dore": [(0, 0, 80, 70)],
 "bague-pierre-bleue": [(0, 0, 206, 80), (106, 76, 132, 92), (132, 76, 206, 104), (118, 88, 134, 100)], "manchette-doree": [(120, 0, 206, 70)],
 "montre-noire": [(0, 0, 70, 75)], "collier-perles": [(75, 40, 142, 85)], "jonc-fin-serti": [(0, 0, 206, 100)], "bague-fleur": [(132, 0, 206, 206), (122, 40, 132, 130)],
}

# Intérieur du collier (buste rouge) : polygone tracé à l'intérieur du rang de perles.
ERASE_POLY = {"collier-perles": [[(56, 0), (150, 0), (147, 60), (136, 145), (101, 172), (70, 146), (59, 60)]]}

def clean(mask, slug):
    """Seuil doux (supprime les fantômes semi-transparents) puis effacement des zones décor."""
    mask = mask.point(lambda a: max(0, min(255, int((a - 64) * 255 / 128))))
    d = ImageDraw.Draw(mask)
    for box in ERASE.get(slug, []):
        d.rectangle(box, fill=0)
    for poly in ERASE_POLY.get(slug, []):
        d.polygon(poly, fill=0)
    return mask
CENTER, EDGE = (40, 33, 22), (11, 10, 8)   # brun doré mat -> noir profond

def backdrop():
    bg = Image.new("RGB", (SIZE, SIZE), EDGE)
    glow = Image.new("L", (SIZE, SIZE), 0)
    ImageDraw.Draw(glow).ellipse((-20, 10, SIZE + 20, SIZE + 50), fill=255)
    glow = glow.filter(ImageFilter.GaussianBlur(45))
    return Image.composite(Image.new("RGB", (SIZE, SIZE), CENTER), bg, glow)

def main(src, dst, sheets):
    session = new_session("isnet-general-use")
    (dst / "vitrine").mkdir(parents=True, exist_ok=True); (dst / "originales").mkdir(parents=True, exist_ok=True)
    sheets.mkdir(parents=True, exist_ok=True)
    done = {}
    for f in sorted(src.glob("*.jpg")):
        key = "_".join(f.stem.replace(" - Copie","").split("_")[:2]); slug = SLUGS.get(key)
        if not slug or slug in done: continue
        img = Image.open(f).convert("RGB")
        big = img.resize((SIZE * 4, SIZE * 4), Image.LANCZOS)
        mask = remove(big, session=session, only_mask=True).resize((SIZE, SIZE), Image.LANCZOS)
        mask = retirer_rouge(img, mask) if slug == "collier-perles" else mask
        mask = clean(incruster(img, mask) if slug in INCRUSTER else mask, slug)
        mask.save(sheets / f"mask-{slug}.png")
        out = Image.composite(img, backdrop(), mask)
        out.save(dst / "vitrine" / f"{slug}.webp", quality=92, method=6)
        img.save(dst / "originales" / f"{slug}.jpg", quality=95)
        done[slug] = (img, out)
    # planche avant / après
    cols = 6; rows = -(-len(done) // cols)
    sheet = Image.new("RGB", (cols * SIZE * 2 + cols * 8, rows * (SIZE + 16)), (255, 255, 255))
    d = ImageDraw.Draw(sheet)
    for i, (slug, (a, b)) in enumerate(done.items()):
        x = (i % cols) * (SIZE * 2 + 8); y = (i // cols) * (SIZE + 16)
        sheet.paste(a, (x, y)); sheet.paste(b, (x + SIZE, y)); d.text((x + 2, y + SIZE + 2), f"{i+1} {slug}", fill=(0, 0, 0))
    sheet.save(sheets / "avant-apres.jpg", quality=88)
    print("traitées:", len(done))

if __name__ == "__main__":
    main(pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]), pathlib.Path(sys.argv[3]))
