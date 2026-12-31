"""Draw the traced outlines over the reference image (ImageMagick) for visual QA.
usage: python3 overlay_check.py out.png [x y w h scale]
"""
import subprocess, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from a2e_shapes import PIECES, fillet_polygon

SRC = os.path.join(os.path.dirname(__file__), "reference", "a2e-logo-source.png")
COLORS = {
    "A": "#ff3030", "A_wedge": "#ffa500", "TWO": "#00ffff", "E_spine": "#ff00ff",
    "E_top": "#00ff00", "E_bottom": "#ffff00", "E_swoosh": "#ff6bff",
}

out = sys.argv[1]
x0, y0, w, h, s = (int(v) for v in (sys.argv[2:7] if len(sys.argv) >= 7 else (150, 240, 1240, 380, 1)))

args = ["convert", SRC, "-crop", f"{w}x{h}+{x0}+{y0}", "+repage", "-filter", "Lanczos", "-resize", f"{s*100}%",
        "-fill", "none", "-strokewidth", "1"]
for name, piece in PIECES.items():
    pts = fillet_polygon(piece["poly"])
    coords = " ".join(f"{(p[0]-x0)*s:.1f},{(p[1]-y0)*s:.1f}" for p in pts + [pts[0]])
    args += ["-stroke", COLORS.get(name, "#ffffff"), "-draw", f"polyline {coords}"]
    # glow walls in white
    for i, p in enumerate(pts):
        if p[2]:
            q = pts[(i + 1) % len(pts)]
            args += ["-stroke", "white", "-strokewidth", "2", "-draw",
                     f"line {(p[0]-x0)*s:.1f},{(p[1]-y0)*s:.1f} {(q[0]-x0)*s:.1f},{(q[1]-y0)*s:.1f}", "-strokewidth", "1"]
args.append(out)
subprocess.check_call(args)
print("wrote", out)
