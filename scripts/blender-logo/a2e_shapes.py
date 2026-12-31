"""
A2E logo -- traced outlines (source of truth).

All coordinates are PIXELS of the reference image (1536 x 1024, y pointing DOWN),
measured from the supplied logo (public/images/a2e-logo-source.png).

Each vertex is  (x, y, r[, tag])
  r   : fillet radius in px (0 = sharp corner).  Fillets are true tangent arcs.
  tag : optional; applies to the straight wall that LEAVES this vertex.
        'glow'  -> that extruded side wall uses the emissive lime material.

Pieces are listed back -> front. `z` is the z of the FRONT face in px (towards
the viewer), `depth` is the extrusion depth in px.
"""
import math

# --------------------------------------------------------------------------
#  Traced outlines
# --------------------------------------------------------------------------
PIECES = {
    # ---- "A" : one polygon, open arch underneath. Right leg is cut behind the 2.
    "A": dict(
        z=0, depth=44, mat="metal",
        poly=[
            (176.0, 594.0, 0),     # bottom-left tip
            (497.0, 221.0, 77),    # outer apex  (rounded -> top at y~262)
            (687.0, 443.0, 0),     # right outer slope, ends behind the 2
            (628.0, 512.0, 0),     # cut line hidden behind the 2's neck
            (489.0, 350.0, 42, "glow"),   # inner arch apex; glowing inner-left wall
            (298.0, 591.0, 0),     # inner foot
        ],
    ),
    # ---- recessed wedge inside the A counter (the "crossbar")
    "A_wedge": dict(
        z=-30, depth=24, mat="wedge",
        poly=[
            (504.0, 434.0, 0),
            (640.0, 534.0, 0),
            (415.0, 536.0, 0),
        ],
    ),
    # ---- "2" : single polygon (top bar + bulb + neck + base bar)
    "TWO": dict(
        z=16, depth=44, mat="metal",
        poly=[
            (625.0, 325.5, 0),      # top-left tip
            (679.0, 263.0, 55),     # top-left rounded corner
            (968.5, 263.0, 92.5),   # bulb (true semicircle, centre ~ (876,355))
            (968.5, 448.0, 92.5),
            (757.0, 448.0, 25),     # concave corner under the bulb
            (711.0, 505.0, 0),      # slot tip
            (970.0, 505.0, 0),      # base bar runs behind the E swoosh
            (898.0, 589.8, 0),
            (540.0, 589.8, 0),      # bottom-left tip
            (716.0, 386.0, 72),     # neck -> middle stroke
            (906.5, 386.0, 30.5),   # inner counter end (semicircle)
            (906.5, 325.0, 30.5),
        ],
    ),
    # ---- E : vertical spine plate (recessed)
    "E_spine": dict(
        z=-18, depth=22, mat="dark",
        poly=[
            (989.0, 272.0, 0),
            (1040.0, 272.0, 0),
            (1040.0, 455.0, 0),
            (989.0, 455.0, 0),
        ],
    ),
    # ---- E : top bar
    "E_top": dict(
        z=10, depth=40, mat="metal",
        poly=[
            (991.0, 269.0, 6),
            (1347.5, 267.5, 0),
            (1280.0, 347.0, 0),
            (1042.0, 347.0, 0),
        ],
    ),
    # ---- E : bottom bar
    "E_bottom": dict(
        z=6, depth=40, mat="metal",
        poly=[
            (1045.0, 506.0, 10),
            (1347.5, 506.0, 0),
            (1277.5, 590.4, 0, "glow"),
            (976.0, 590.4, 0),
        ],
    ),
    # ---- E : swoosh + glowing middle bar (front-most piece)
    "E_swoosh": dict(
        z=30, depth=44, mat="swoosh",
        poly=[
            (874.0, 590.4, 0, "glow"),     # bottom-left tip, glowing base wall
            (965.0, 590.4, 55),
            (1084.8, 447.5, 45),
            (1257.5, 447.5, 0, "glow"),    # glowing right end wall
            (1315.0, 384.0, 0),
            (1046.0, 384.0, 45),
        ],
    ),
}

# logo-space centre / scale used when converting to world units
CENTER_PX = (762.0, 427.0)
UNIT_PX = 100.0          # 100 px -> 1 world unit
ARC_STEP_DEG = 4.0


# --------------------------------------------------------------------------
#  Geometry helpers (pure python, no bpy)
# --------------------------------------------------------------------------
def _unit(vx, vy):
    l = math.hypot(vx, vy)
    return vx / l, vy / l


def fillet_polygon(poly):
    """Return [(x, y, tag)] with every rounded vertex replaced by a tangent arc."""
    n = len(poly)
    out = []
    for i in range(n):
        x, y, r = poly[i][:3]
        tag = poly[i][3] if len(poly[i]) > 3 else None
        if r <= 0:
            out.append((x, y, tag))
            continue
        px, py = poly[i - 1][:2]
        nx, ny = poly[(i + 1) % n][:2]
        v1 = _unit(px - x, py - y)
        v2 = _unit(nx - x, ny - y)
        dot = max(-1.0, min(1.0, v1[0] * v2[0] + v1[1] * v2[1]))
        theta = math.acos(dot)                 # interior angle between rays
        t = r / math.tan(theta / 2.0)          # tangent length
        l1 = math.hypot(px - x, py - y)
        l2 = math.hypot(nx - x, ny - y)
        if t > l1 + 1e-6 or t > l2 + 1e-6:
            raise ValueError(f"fillet too large at vertex {i} ({x},{y}) r={r} t={t:.1f} l1={l1:.1f} l2={l2:.1f}")
        t1 = (x + v1[0] * t, y + v1[1] * t)
        t2 = (x + v2[0] * t, y + v2[1] * t)
        bx, by = _unit(v1[0] + v2[0], v1[1] + v2[1])
        d = r / math.sin(theta / 2.0)
        cx, cy = x + bx * d, y + by * d
        a1 = math.atan2(t1[1] - cy, t1[0] - cx)
        a2 = math.atan2(t2[1] - cy, t2[0] - cx)
        da = a2 - a1
        while da > math.pi:
            da -= 2 * math.pi
        while da < -math.pi:
            da += 2 * math.pi
        steps = max(4, int(math.ceil(abs(math.degrees(da)) / ARC_STEP_DEG)))
        for s in range(steps + 1):
            a = a1 + da * s / steps
            # arc points carry no glow tag; the straight segment leaving the
            # arc's last point carries the vertex tag
            out.append((cx + r * math.cos(a), cy + r * math.sin(a), tag if s == steps else None))
    # drop duplicates
    clean = []
    for p in out:
        if clean and abs(p[0] - clean[-1][0]) < 1e-4 and abs(p[1] - clean[-1][1]) < 1e-4:
            # keep the tag if the duplicate carried one
            if p[2] and not clean[-1][2]:
                clean[-1] = (clean[-1][0], clean[-1][1], p[2])
            continue
        clean.append(p)
    if abs(clean[0][0] - clean[-1][0]) < 1e-4 and abs(clean[0][1] - clean[-1][1]) < 1e-4:
        clean.pop()
    return clean


def signed_area(pts):
    a = 0.0
    for i in range(len(pts)):
        x1, y1 = pts[i][:2]
        x2, y2 = pts[(i + 1) % len(pts)][:2]
        a += x1 * y2 - x2 * y1
    return a / 2.0


if __name__ == "__main__":
    for k, v in PIECES.items():
        pts = fillet_polygon(v["poly"])
        print(f"{k:10s} verts={len(pts):4d} area={abs(signed_area(pts)):9.0f}px2 glow-edges={sum(1 for p in pts if p[2])}")
