"""
Build the A2E logo as a real 3D asset in Blender (bpy) and export it as GLB.

    python3 scripts/blender-logo/build_a2e.py [--render preview.png]

Coordinate mapping (pixels of the reference image -> Blender world units):
    x_b =  (X - CX) / 100         (right)
    z_b = -(Y - CY) / 100         (up)
    y_b = -(Zfront) / 100         (Blender looks along +Y, so -Y is towards the viewer)
glTF export converts Z-up -> Y-up, so the logo faces +Z in three.js.
"""
import bpy, bmesh, math, os, sys
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from a2e_shapes import PIECES, fillet_polygon, CENTER_PX, UNIT_PX

OUT_GLB = os.path.join(HERE, "..", "..", "public", "brand", "a2e-logo.glb")
CX, CY = CENTER_PX
U = UNIT_PX

# bounding box (px) used for the shared planar UVs, so textures line up across pieces
UV_X0, UV_X1 = 170.0, 1355.0
UV_Y0, UV_Y1 = 255.0, 600.0

BEVEL_W = 0.034      # ~3.4 px, matches the thin bright chamfer on the original
BEVEL_SEG = 2


# ---------------------------------------------------------------- scene reset
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


# ---------------------------------------------------------------- materials
def make_mat(name, base, metallic=1.0, rough=0.35, emission=None, emit_strength=0.0, aniso=0.0, clearcoat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*base, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = rough
    if "Anisotropic" in bsdf.inputs:
        bsdf.inputs["Anisotropic"].default_value = aniso
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = clearcoat
    if emission is not None:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emit_strength
    return m


LIME = (0.62, 1.0, 0.08)
MATS = {
    "A2E_Metal":  make_mat("A2E_Metal",  (0.80, 0.82, 0.85), 1.0, 0.34, aniso=0.55),
    "A2E_Swoosh": make_mat("A2E_Swoosh", (0.80, 0.82, 0.85), 1.0, 0.30, aniso=0.55),
    "A2E_Wedge":  make_mat("A2E_Wedge",  (0.74, 0.78, 0.70), 1.0, 0.36, aniso=0.5),
    "A2E_Dark":   make_mat("A2E_Dark",   (0.30, 0.32, 0.36), 1.0, 0.45, aniso=0.4),
    "A2E_Text":   make_mat("A2E_Text",   (0.78, 0.80, 0.83), 1.0, 0.34, aniso=0.5),
    "A2E_Side":   make_mat("A2E_Side",   (0.16, 0.17, 0.19), 1.0, 0.42),
    "A2E_Bevel":  make_mat("A2E_Bevel",  (0.95, 0.96, 0.98), 1.0, 0.12),
    "A2E_Glow":   make_mat("A2E_Glow",   LIME, 0.0, 0.35, emission=LIME, emit_strength=6.0),
}
FACE_MAT = {"metal": "A2E_Metal", "swoosh": "A2E_Swoosh", "wedge": "A2E_Wedge", "dark": "A2E_Dark"}
SLOT_SIDE, SLOT_GLOW, SLOT_BEVEL = 1, 2, 3


# ---------------------------------------------------------------- geometry
def P(x, y, zf):
    return Vector(((x - CX) / U, -zf / U, -(y - CY) / U))


def build_piece(name, spec):
    pts = fillet_polygon(spec["poly"])
    zf, depth = spec["z"], spec["depth"]
    n = len(pts)

    bm = bmesh.new()
    vf = [bm.verts.new(P(x, y, zf)) for x, y, _ in pts]
    vb = [bm.verts.new(P(x, y, zf - depth)) for x, y, _ in pts]
    bm.verts.ensure_lookup_table()

    front = bm.faces.new(vf)
    front.material_index = 0
    back = bm.faces.new(list(reversed(vb)))
    back.material_index = SLOT_SIDE
    for i in range(n):
        j = (i + 1) % n
        f = bm.faces.new((vf[j], vf[i], vb[i], vb[j]))
        f.material_index = SLOT_GLOW if pts[i][2] == "glow" else SLOT_SIDE
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    # make sure the front face looks at the viewer (-Y)
    bm.faces.ensure_lookup_table()
    if front.normal.y > 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces[:])

    # bevel weight only on the ring of the FRONT face
    w = bm.edges.layers.float.get("bevel_weight_edge") or bm.edges.layers.float.new("bevel_weight_edge")
    for e in front.edges:
        e[w] = 1.0

    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new(name, me)
    scene.collection.objects.link(obj)

    # material slots: 0 face, 1 side, 2 glow, 3 bevel
    for mname in (FACE_MAT[spec["mat"]], "A2E_Side", "A2E_Glow", "A2E_Bevel"):
        me.materials.append(MATS[mname])

    # bevel
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    mod = obj.modifiers.new("Bevel", "BEVEL")
    mod.width = BEVEL_W
    mod.segments = BEVEL_SEG
    mod.limit_method = "WEIGHT"
    mod.material = SLOT_BEVEL
    mod.profile = 0.6
    mod.use_clamp_overlap = True
    bpy.ops.object.modifier_apply(modifier="Bevel")

    # smooth shading by angle (explicit, no operator context needed):
    # arc segments (~4 deg) stay smooth, chamfer facets / walls / front face stay crisp & flat
    bm2 = bmesh.new()
    bm2.from_mesh(obj.data)
    for e in bm2.edges:
        if len(e.link_faces) == 2:
            ang = e.link_faces[0].normal.angle(e.link_faces[1].normal)
            e.smooth = ang < math.radians(14)
        else:
            e.smooth = False
    for f in bm2.faces:
        f.smooth = True
    bm2.to_mesh(obj.data)
    bm2.free()

    # shared planar UVs (front projection) so brushed-metal / gradients align across pieces
    me = obj.data
    uv = me.uv_layers.new(name="UVMap")
    for loop in me.loops:
        v = me.vertices[loop.vertex_index].co
        X = v.x * U + CX
        Y = -v.z * U + CY
        uv.data[loop.index].uv = ((X - UV_X0) / (UV_X1 - UV_X0), 1.0 - (Y - UV_Y0) / (UV_Y1 - UV_Y0))
    obj.select_set(False)
    return obj


objs = []
for name, spec in PIECES.items():
    o = build_piece(name, spec)
    objs.append(o)
    print(f"{name:10s} verts={len(o.data.vertices):5d} faces={len(o.data.polygons):5d}")

# ---------------------------------------------------------------- wordmark "A2EFlow"
# Michroma (OFL) glyphs, each fitted to the box measured from the reference image.
FONT_PATH = os.path.join(HERE, "fonts", "Michroma-Regular.ttf")
WORD = [  # char, x0, x1, y_top, y_bottom (reference-image pixels), outline offset (em) = stroke weight
    ("A", 407.0, 511.0, 692.0, 754.5, 0.020),
    ("2", 550.0, 630.0, 692.0, 754.5, 0.022),
    ("E", 673.0, 751.0, 692.0, 754.5, 0.022),
    ("F", 788.0, 860.0, 692.0, 754.5, 0.008),
    ("l", 898.0, 906.5, 690.0, 754.5, 0.0),
    ("o", 939.0, 1006.0, 703.0, 755.0, 0.006),
    ("w", 1035.0, 1136.0, 703.0, 755.0, 0.0),
]
WORD_Z, WORD_DEPTH = 10.0, 16.0


def post_process(obj):
    """smooth-by-angle + shared planar UVs (same recipe as the main pieces)."""
    bm2 = bmesh.new()
    bm2.from_mesh(obj.data)
    def edge_angle(e):
        a, b = e.link_faces[0].normal, e.link_faces[1].normal
        return math.pi if (a.length < 1e-6 or b.length < 1e-6) else a.angle(b)
    for e in bm2.edges:
        e.smooth = len(e.link_faces) == 2 and edge_angle(e) < math.radians(14)
    for f in bm2.faces:
        f.smooth = True
    bm2.to_mesh(obj.data)
    bm2.free()
    me = obj.data
    uv = me.uv_layers.new(name="UVMap")
    for loop in me.loops:
        v = me.vertices[loop.vertex_index].co
        X = v.x * U + CX
        Y = -v.z * U + CY
        uv.data[loop.index].uv = ((X - UV_X0) / (UV_X1 - UV_X0), 1.0 - (Y - UV_Y0) / (UV_Y1 - UV_Y0))


def build_wordmark():
    font = bpy.data.fonts.load(FONT_PATH)
    glyphs = []
    y_front = -WORD_Z / U
    for ch, x0, x1, yt, yb, weight in WORD:
        cu = bpy.data.curves.new(f"g_{ch}", "FONT")
        cu.body, cu.font, cu.size, cu.resolution_u = ch, font, 1.0, 6
        cu.offset = weight
        cu.fill_mode = "FRONT"
        ob = bpy.data.objects.new(f"g_{ch}", cu)
        scene.collection.objects.link(ob)
        bpy.ops.object.select_all(action="DESELECT")
        bpy.context.view_layer.objects.active = ob
        ob.select_set(True)
        bpy.ops.object.convert(target="MESH")
        ob = bpy.context.view_layer.objects.active
        me = ob.data
        xs = [v.co.x for v in me.vertices]
        ys = [v.co.y for v in me.vertices]
        minx, maxx, miny, maxy = min(xs), max(xs), min(ys), max(ys)

        bm = bmesh.new()
        bm.from_mesh(me)
        for v in bm.verts:
            X = x0 + (v.co.x - minx) / (maxx - minx) * (x1 - x0)
            Y = yt + (maxy - v.co.y) / (maxy - miny) * (yb - yt)
            v.co = P(X, Y, WORD_Z)
        bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-6)
        bm.faces.ensure_lookup_table()
        for f in bm.faces:
            f.normal_update()
            if f.normal.y > 0:
                f.normal_flip()
        # explicit solid: front fill + shifted/flipped back copy + a wall quad on every boundary edge
        bmesh.ops.dissolve_degenerate(bm, dist=1e-7, edges=bm.edges[:])
        bm.faces.ensure_lookup_table()
        front_faces = list(bm.faces)
        front = set(front_faces)
        boundary = []
        for e in bm.edges:
            if len(e.link_faces) == 1:
                f = e.link_faces[0]
                for l in f.loops:
                    if l.edge == e:
                        boundary.append((l.vert, l.link_loop_next.vert))
                        break
        shift = Vector((0.0, WORD_DEPTH / U, 0.0))
        vmap = {v: bm.verts.new(v.co + shift) for v in list(bm.verts)}
        back_faces = [bm.faces.new([vmap[v] for v in reversed([lv for lv in f.verts])]) for f in front_faces]
        wall_faces = [bm.faces.new((v2, v1, vmap[v1], vmap[v2])) for v1, v2 in boundary]
        bm.faces.ensure_lookup_table()
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        bm.normal_update()
        if front_faces[0].normal.y > 0:
            bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
            bm.normal_update()
        for f in bm.faces:
            f.material_index = 0 if f in front else 1
        w = bm.edges.layers.float.get("bevel_weight_edge") or bm.edges.layers.float.new("bevel_weight_edge")
        for f in wall_faces:
            for e in f.edges:
                if any(lf in front for lf in e.link_faces):
                    e[w] = 1.0
        print(f"   {ch}: front={len(front_faces)} back={len(back_faces)} walls={len(wall_faces)}")
        bm.to_mesh(me)
        bm.free()

        ob.data.materials.clear()
        for mname in ("A2E_Text", "A2E_Side", "A2E_Glow", "A2E_Bevel"):
            ob.data.materials.append(MATS[mname])
        bev = ob.modifiers.new("Bevel", "BEVEL")
        bev.width, bev.segments, bev.profile = 0.011, 2, 0.6
        bev.limit_method, bev.material = "WEIGHT", SLOT_BEVEL
        bpy.ops.object.modifier_apply(modifier="Bevel")
        post_process(ob)
        used = sorted({p.material_index for p in ob.data.polygons})
        print(f"glyph {ch}: verts={len(ob.data.vertices)} faces={len(ob.data.polygons)} slots={used}")
        glyphs.append(ob)
    bpy.ops.object.select_all(action="DESELECT")
    for g in glyphs:
        g.select_set(True)
    bpy.context.view_layer.objects.active = glyphs[0]
    bpy.ops.object.join()
    word = bpy.context.view_layer.objects.active
    word.name = "WORDMARK"
    word.data.name = "WORDMARK"
    return word


objs.append(build_wordmark())

# ---------------------------------------------------------------- export
os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=OUT_GLB,
    export_format="GLB",
    export_apply=True,
    export_yup=True,
    export_texcoords=True,
    export_normals=True,
    export_materials="EXPORT",
    export_cameras=False,
    export_lights=False,
)
print("exported", OUT_GLB, os.path.getsize(OUT_GLB) // 1024, "KB")

# ---------------------------------------------------------------- optional preview render
if "--render" in sys.argv:
    out_png = sys.argv[sys.argv.index("--render") + 1]
    world = bpy.data.worlds.new("W")
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (0.05, 0.055, 0.065, 1)
    bg.inputs[1].default_value = 1.0
    scene.world = world

    def area(loc, energy, size, color=(1, 1, 1)):
        ld = bpy.data.lights.new("L", "AREA")
        ld.energy, ld.size, ld.color = energy, size, color
        lo = bpy.data.objects.new("L", ld)
        scene.collection.objects.link(lo)
        lo.location = loc
        d = Vector((0, 0, 0)) - Vector(loc)
        lo.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()

    area((-6, -14, 8), 2600, 10)
    area((9, -12, -3), 1800, 8, (0.8, 0.9, 1.0))
    area((0, -10, 10), 1200, 14)

    cam_d = bpy.data.cameras.new("Cam")
    cam_d.lens = 70
    cam = bpy.data.objects.new("Cam", cam_d)
    scene.collection.objects.link(cam)
    cam.location = (3.0, -26, -1.6)
    cam.rotation_euler = (Vector((0, 0, -1.3)) - Vector(cam.location)).to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.device = "CPU"
    scene.render.resolution_x, scene.render.resolution_y = 1280, 560
    scene.render.filepath = out_png
    bpy.ops.render.render(write_still=True)
    print("rendered", out_png)
