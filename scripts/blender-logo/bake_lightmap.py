"""
Bake a smooth luminance ("light falloff") map from the reference artwork.

For every pixel that belongs to a metal face (union of the traced outlines, eroded to
drop the bevel rims, minus the lime glow) we take the original luminance, diffuse it
into the gaps with a masked blur, normalise to mean 1 and store it in the same planar UV
window the Blender build uses (x 170..1355, y 255..600 of the reference image).

The three.js materials multiply their base colour by this map, so each face keeps the
original's light/dark banding while the PBR environment adds the live reflections.

usage: python3 scripts/blender-logo/bake_lightmap.py
"""
import os, subprocess, sys, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from a2e_shapes import PIECES, fillet_polygon

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "reference", "a2e-logo-source.png")
OUT = os.path.join(HERE, "..", "..", "public", "brand", "a2e-lightmap.png")
X0, X1, Y0, Y1 = 170, 1355, 255, 600
W, H = X1 - X0, Y1 - Y0
MULT_MAX = 1.6        # stored value 1.0 == 1.6x  (materials multiply their colour by 1.6)
CONTRAST = 0.95


def run(*args):
    subprocess.check_call([str(a) for a in args])


def out(*args):
    return subprocess.check_output([str(a) for a in args]).decode().strip()


tmp = tempfile.mkdtemp()
t = lambda n: os.path.join(tmp, n)

# 1) window of the reference, linear-light luminance
run("convert", SRC, "-crop", f"{W}x{H}+{X0}+{Y0}", "+repage", t("win.png"))
run("convert", t("win.png"), "-colorspace", "RGB", "-colorspace", "Gray", "-depth", "16", t("luma.png"))

# 2) union of all traced faces
draw = ["convert", "-size", f"{W}x{H}", "xc:black", "-fill", "white", "-stroke", "none"]
for piece in PIECES.values():
    pts = fillet_polygon(piece["poly"])
    coords = " ".join(f"{p[0]-X0:.1f},{p[1]-Y0:.1f}" for p in pts)
    draw += ["-draw", f"polygon {coords}"]
draw += ["-colorspace", "Gray", t("faces.png")]
run(*draw)
run("convert", t("faces.png"), "-morphology", "Erode", "Disk:6", t("faces_er.png"))

# 3) drop the lime glow (green >> blue) incl. its halo
run("convert", t("win.png"), "-fx", "((g-b)>0.10) ? 0 : 1", "-colorspace", "Gray", t("nolime0.png"))
run("convert", t("nolime0.png"), "-morphology", "Erode", "Disk:7", t("nolime.png"))
run("convert", t("faces_er.png"), t("nolime.png"), "-compose", "multiply", "-composite", "-depth", "16", t("mask.png"))

# 4) masked blur at two scales, diffuse into holes
run("convert", t("luma.png"), t("mask.png"), "-compose", "multiply", "-composite", "-blur", "0x13", t("n1.png"))
run("convert", t("mask.png"), "-blur", "0x13", t("d1.png"))
run("convert", t("luma.png"), t("mask.png"), "-compose", "multiply", "-composite", "-blur", "0x55", t("n2.png"))
run("convert", t("mask.png"), "-blur", "0x55", t("d2.png"))
run("convert", t("n1.png"), t("d1.png"), t("n2.png"), t("d2.png"),
    "-fx", "(u[1]>0.12) ? u[0]/u[1] : u[2]/max(u[3],0.002)", "-depth", "16", t("smooth.png"))

# 5) normalise by the mean luminance inside the mask
mean_num = float(out("convert", t("luma.png"), t("mask.png"), "-compose", "multiply", "-composite", "-format", "%[fx:mean]", "info:"))
mean_den = float(out("convert", t("mask.png"), "-format", "%[fx:mean]", "info:"))
M = mean_num / mean_den
print(f"mean face luminance (linear) = {M:.4f}")

fx = (f"m=1+{CONTRAST}*(u/{M}-1); m=min(max(m,0.42),{MULT_MAX}); pow(m/{MULT_MAX},1/2.2)")
os.makedirs(os.path.dirname(OUT), exist_ok=True)
run("convert", t("smooth.png"), "-fx", fx, "-resize", "50%", "-colorspace", "Gray", "-depth", "8", OUT)
print("wrote", OUT, os.path.getsize(OUT) // 1024, "KB")
# preview, upscaled, for QA
run("convert", OUT, "-resize", "200%", os.path.join(HERE, "..", ".trace", "lightmap_preview.png"))
