# Masque 1920x1080 : estompe les bords de l'image utile (228,110 -> 1692,968) vers le noir.
# Hors image utile (bandes noires, filigrane compris) : 1 = pixels inchangés.
import sys
import numpy as np
from PIL import Image
W, H = 1920, 1080
X0, Y0, X1, Y1 = 228, 110, 1692, 968
FG, FH, FB, FD = 170, 90, 90, 26   # gauche, haut, bas, droite (droite étroite : la bague s'approche du bord)
def rampe(d, largeur):
    t = np.clip(d / largeur, 0, 1)
    return t * t * (3 - 2 * t)
x = np.arange(W)[None, :]; y = np.arange(H)[:, None]
m = rampe(x - X0, FG) * rampe(X1 - 1 - x, FD) * rampe(y - Y0, FH) * rampe(Y1 - 1 - y, FB)
dedans = (x >= X0 - 8) & (x < X1 + 4) & (y >= Y0 - 8) & (y < Y1 + 8)  # marge : bord utile à 1-2 px près, filigrane dès x 1702
m = np.where(dedans, m, 1.0)
Image.fromarray((m * 255).round().astype(np.uint8), 'L').convert('RGB').save(sys.argv[1])
