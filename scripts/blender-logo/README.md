# A2E logo – Blender pipeline

The 3D logo is **not** hand-waved: every outline is traced from the supplied artwork
(`reference/a2e-logo-source.png`, 1536×1024) and built headlessly in Blender (`bpy`).
The exported model ships in this repo at `public/brand/a2e-logo.glb` with its baked
light map at `public/brand/a2e-lightmap.png`; the landing page renders it via
`src/components/Landing/A2EMark3D.tsx`.

| step | file | what it does |
| ---- | ---- | ------------ |
| 1 | `a2e_shapes.py` | Traced outlines in image pixels (straight edges + true tangent-arc fillets). Single source of truth. |
| 2 | `overlay_check.py` | Draws the outlines over the reference image for visual QA. |
| 3 | `build_a2e.py` | Blender: bmesh front face + extruded walls, bevelled rim, per-wall glow material, shared planar UVs, "A2EFlow" glyphs (Michroma, fitted to measured boxes) → `public/brand/a2e-logo.glb`. |
| 4 | `bake_lightmap.py` | Bakes the reference's light falloff into `public/brand/a2e-lightmap.png` (same UV window as the model). |

```bash
pip install bpy==5.0.1          # Blender as a Python module (Python 3.11)
python3 scripts/blender-logo/build_a2e.py                    # rebuild the GLB
python3 scripts/blender-logo/build_a2e.py --render out.png   # + Cycles preview
python3 scripts/blender-logo/bake_lightmap.py                # re-bake the light map
python3 scripts/blender-logo/overlay_check.py out.png        # outline-vs-artwork check
```

Units: 100 px of the reference = 1 world unit; the logo is centred on the origin and
faces +Z in three.js (Blender -Y).
