"""Baut das Hackwiki-Gehirn im Glas prozedural und exportiert es als GLB.

In Blender (>= 5.x) ausführen, siehe README.md in diesem Ordner.
Die Szene heißt "BrainJar", andere Szenen bleiben unberührt.
Das Wasser, die Blasen und die Iris entstehen erst in three.js (assets/js/brain-jar/).
"""
import math
import bmesh
import bpy
import numpy as np
from mathutils import Vector

OUT = globals().get("OUT", "/tmp/brain-jar.glb")
SCENE = "BrainJar"

sc = bpy.data.scenes.get(SCENE) or bpy.data.scenes.new(SCENE)
bpy.context.window.scene = sc
for o in list(sc.objects):
    bpy.data.objects.remove(o, do_unlink=True)


def lin(rgb):
    c = np.array(rgb) / 255.0
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


TOP, BOT, DARK = lin((244, 128, 138)), lin((128, 84, 168)), lin((44, 14, 74))


def smooth(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def material(name, rgb=(0.8, 0.8, 0.8), rough=0.4, vertex=False, alpha=1.0):
    m = bpy.data.materials.get(name)
    if m:
        bpy.data.materials.remove(m)
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Roughness"].default_value = rough
    b.inputs["Base Color"].default_value = (*rgb, 1)
    b.inputs["Alpha"].default_value = alpha
    if vertex:
        v = m.node_tree.nodes.new("ShaderNodeVertexColor")
        v.layer_name = "Color"
        m.node_tree.links.new(v.outputs[0], b.inputs["Base Color"])
    return m


M_BRAIN = material("Brain", rough=0.35, vertex=True)
M_GLASS = material("Glass", (0.8, 0.9, 1), 0.05, alpha=0.2)
M_EYE = material("Eye", (0.95, 0.95, 0.9), 0.1)
M_PAPER = material("Paper", (0.5, 0.49, 0.43), 0.9)


def make(name, verts, faces, mat, color=None, parent=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata(np.asarray(verts).tolist(), [], [list(map(int, f)) for f in faces])
    me.update()
    if color is not None:
        at = me.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
        at.data.foreach_set("color", np.asarray(color, dtype=np.float32).ravel())
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    me.materials.append(mat)
    o = bpy.data.objects.new(name, me)
    sc.collection.objects.link(o)
    o.parent = parent
    return o


def brain_color(z, h):
    """RGB = Farbverlauf oben rosa / unten lila, Furchen dunkel. A = Furchentiefe (0 tief, 1 oben)."""
    g = smooth((z + 0.75) / 1.35)[:, None]
    c = BOT * (1 - g) + TOP * g
    k = smooth((h - 0.2) / 0.6)[:, None]
    return np.concatenate([DARK * (1 - k) + c * k, np.clip(h, 0.02, 1)[:, None]], 1)


def ico(sub):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
    bm.verts.ensure_lookup_table()
    P = np.array([v.co[:] for v in bm.verts])
    nb = np.full((len(P), 6), -1)
    for v in bm.verts:
        for i, e in enumerate(v.link_edges):
            nb[v.index, i] = e.other_vert(v).index
    for i in range(6):
        m = nb[:, i] < 0
        nb[m, i] = np.nonzero(m)[0]
    F = np.array([[v.index for v in f.verts] for f in bm.faces])
    bm.free()
    return P, nb, F


def hemisphere(P, nb, F, s, seed):
    n = len(P)
    px, py, pz = P.T
    lat = np.where(px > 0, 0.43 + 0.47 * px, 0.43 - 0.425 * (1 - (1 - np.abs(px)) ** 2.8))
    B = np.stack([
        s * lat * (1 - 0.10 * np.clip(-pz, 0, 1) ** 2 + 0.03 * pz),
        0.74 * np.sign(py) * np.abs(py) ** 0.92,
        0.88 * np.sign(pz) * np.abs(pz) ** 0.93,
    ], 1)
    rng = np.random.default_rng(seed)
    for _ in range(5):
        d = rng.normal(size=3)
        d /= np.linalg.norm(d)
        B *= (1 + 0.014 * np.sin(3.2 * (P @ d) + rng.uniform(0, 6)))[:, None]
    if s < 0:
        F = F[:, ::-1]
    fn = np.cross(B[F[:, 1]] - B[F[:, 0]], B[F[:, 2]] - B[F[:, 0]])
    N = np.zeros_like(B)
    for i in range(3):
        np.add.at(N, F[:, i], fn)
    N /= np.linalg.norm(N, axis=1, keepdims=True)

    def blur(u, k):
        for _ in range(k):
            u = 0.4 * u + 0.1 * u[nb].sum(1)
        return u

    # Windungen: iterierte Difference-of-Gaussians ergibt ein Labyrinthmuster (Turing)
    u = rng.normal(size=n)
    for _ in range(70):
        a = blur(u, 18)
        w = a - blur(a, 28)
        u = np.tanh(3.2 * w / w.std() + 0.28)
    a = blur(u, 6)
    sulcus = a < np.quantile(a, 0.17)
    L = np.linalg.norm(B[nb] - B[:, None], axis=2)
    d = np.where(sulcus, 0, 9.0)
    for _ in range(40):
        d = np.minimum(d, (d[nb] + L).min(1))
    t = np.clip(d / 0.055, 0, 1)
    h = blur(np.sqrt(1 - (1 - t) ** 2), 3)
    V = B + N * ((h - 1) * 0.075)[:, None]
    for _ in range(3):
        V = 0.5 * V + V[nb].sum(1) / 12
    V[:, 0] = np.where(s * V[:, 0] < 0.004, s * 0.004, V[:, 0])
    return V, F, brain_color(V[:, 2], h)


def empty(name, loc=(0, 0, 0), parent=None):
    e = bpy.data.objects.new(name, None)
    e.location = loc
    e.empty_display_size = 0.1
    e.parent = parent
    sc.collection.objects.link(e)
    return e


# ---------- Gehirn ----------
root = empty("BrainRoot", (0, 0, 1.32))
P, nb, F = ico(7)
parts = [make(f"Hemi{i}", *(lambda r: (r[0], r[1], M_BRAIN, r[2]))(hemisphere(P, nb, F, s, seed)))
         for i, (s, seed) in enumerate(((-1, 3), (1, 11)))]

Q, _, G = ico(5)
# dunkler Kern, damit man nicht durch den Spalt schaut
core = Q * [0.10, 0.56, 0.68]
parts.append(make("Core", core, G, M_BRAIN, np.tile([*DARK, 0.02], (len(core), 1))))
# Kleinhirn mit waagrechten Lamellen
for s in (-1, 1):
    r = 0.5 + 0.5 * np.cos(Q[:, 2] * 24)
    h = np.sqrt(r)
    V = Q * [0.33, 0.27, 0.23] * (1 - 0.07 * (1 - h))[:, None] + [s * 0.27, 0.34, -0.80]
    c = brain_color(V[:, 2] + 0.12, h)
    parts.append(make("Cereb", V, G, M_BRAIN, c))
# Hirnstamm
t = (Q[:, 2] + 1) / 2
rad = 0.10 + 0.05 * t
V = np.stack([Q[:, 0] * rad, Q[:, 1] * rad + 0.10 - 0.05 * (1 - t), -0.88 + Q[:, 2] * 0.21], 1)
parts.append(make("Stem", V, G, M_BRAIN, brain_color(V[:, 2] + 0.25, np.ones(len(V)))))

bpy.ops.object.select_all(action="DESELECT")
for p in parts:
    p.select_set(True)
sc.view_layers[0].objects.active = parts[0]
bpy.ops.object.join()
brain = parts[0]
brain.name = brain.data.name = "Brain"
dec = brain.modifiers.new("Decimate", "DECIMATE")
dec.ratio = 0.32
bpy.ops.object.modifier_apply(modifier="Decimate")
brain.parent = root

# ---------- Banner: Sticker außen auf der Glaswand (UV 0..1, Textur kommt aus three.js) ----------
W, H, NX, NY = 1.46, 1.46 * 406 / 1024, 48, 16
STICKER_Z, STICKER_TILT = 1.17, math.radians(3.5)


def jar_radius(z):
    """Außenradius des Glases, passend zum Profil von JarGlass."""
    return 1.06 + (1.24 - 1.06) * (z - 0.08) / (2.74 - 0.08)


V, uv = [], []
for j in range(NY + 1):
    for i in range(NX + 1):
        a, b = i / NX, j / NY
        u, v = (a - 0.5) * W, (b - 0.5) * H
        u, v = u * math.cos(STICKER_TILT) - v * math.sin(STICKER_TILT), u * math.sin(STICKER_TILT) + v * math.cos(STICKER_TILT)
        z = STICKER_Z + v
        # Ecken lösen sich minimal vom Glas
        r = jar_radius(z) + 0.008 + 0.035 * abs(2 * a - 1) ** 10 * abs(2 * b - 1) ** 3
        th = u / jar_radius(STICKER_Z)
        V.append((r * math.sin(th), -r * math.cos(th), z))
        uv.append((a, b))
Fb = [(j * (NX + 1) + i, j * (NX + 1) + i + 1, (j + 1) * (NX + 1) + i + 1, (j + 1) * (NX + 1) + i)
      for j in range(NY) for i in range(NX)]
banner = make("Banner", V, Fb, M_PAPER)
lay = banner.data.uv_layers.new(name="UVMap")
for lp in banner.data.loops:
    lay.data[lp.index].uv = uv[lp.vertex_index]

# ---------- Augen: Augapfel + zwei Lider je Auge, Radius 1, Blick nach -Y ----------
ball = [Q * 1.0, G]


def lid_mesh(sign):
    nu, nv = 40, 16
    prof = [(1.17, v / nv * math.pi / 2) for v in range(nv + 1)]
    edge = [(1.17 - 0.07 * (1 - math.cos(k / 6 * math.pi)), -0.07 * math.sin(k / 6 * math.pi)) for k in range(1, 6)]
    inner = [(1.03, v / nv * math.pi / 2) for v in range(nv + 1)]
    rings = [(r, a) for r, a in reversed(prof)] + edge + inner
    V, C = [], []
    for r, a in rings:
        for i in range(nu):
            p = i / nu * 2 * math.pi
            V.append((r * math.cos(a) * math.cos(p), r * math.cos(a) * math.sin(p), sign * r * math.sin(a)))
            k = smooth(np.array([(a + 0.02) / 0.22]))[0]
            C.append([*(DARK * (1 - k) + (TOP if sign > 0 else TOP * 0.55 + BOT * 0.45) * k), 1])
    Fq = []
    for j in range(len(rings) - 1):
        for i in range(nu):
            q = (j * nu + i, (j + 1) * nu + i, (j + 1) * nu + (i + 1) % nu, j * nu + (i + 1) % nu)
            Fq.append(q if sign > 0 else q[::-1])
    return V, Fq, C


deps = bpy.context.evaluated_depsgraph_get()
deps.update()
# Drei gleich große Augen dicht nebeneinander, wie Blinky aus den Simpsons
EYE_R, EYE_Z = 0.195, 0.50
EYES = (("EyeL", -0.395), ("EyeMid", 0.0), ("EyeR", 0.395))
hits = []
for x in (-0.45, -0.3, 0.3, 0.45):
    for dz in (-0.1, 0, 0.1):
        ok, loc, *_ = brain.ray_cast(Vector((x, -3, EYE_Z + dz)), Vector((0, 1, 0)))
        if ok:
            hits.append(loc.y)
eye_y = float(np.median(hits))
shared = {}
for name, x in EYES:
    z, r = EYE_Z, EYE_R
    y = eye_y + 0.35 * x * x  # Reihe folgt leicht der Rundung
    e = empty(name, (x, y, z), root)
    e.scale = (r, r, r)
    # leicht nach außen/oben schauen lassen
    e.rotation_euler = (-0.12, 0, 0.35 * x)
    if not shared:
        shared["Ball"] = make(name + "_Ball", *ball, M_EYE, parent=e)
        shared["LidUp"] = make(name + "_LidUp", *(lambda q: (q[0], q[1], M_BRAIN, q[2]))(lid_mesh(1)), parent=e)
        shared["LidLow"] = make(name + "_LidLow", *(lambda q: (q[0], q[1], M_BRAIN, q[2]))(lid_mesh(-1)), parent=e)
    else:
        for part, src in shared.items():
            c = bpy.data.objects.new(f"{name}_{part}", src.data)
            c.parent = e
            sc.collection.objects.link(c)

# ---------- Glas ----------


def lathe(name, prof, seg=96):
    V, Fq = [], []
    for r, z in prof:
        for i in range(seg):
            p = i / seg * 2 * math.pi
            V.append((r * math.cos(p), r * math.sin(p), z))
    for j in range(len(prof) - 1):
        for i in range(seg):
            Fq.append((j * seg + i, j * seg + (i + 1) % seg, (j + 1) * seg + (i + 1) % seg, (j + 1) * seg + i))
    o = make(name, V, Fq, M_GLASS)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bm.to_mesh(o.data)
    bm.free()
    o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons))
    return o


def arc(cx, cz, r, a0, a1, n=6):
    return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)),
             cz + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


# Außenwand 1.06 (unten) bis 1.24 (oben), Wandstärke 0.06, Innenboden bei z = 0.10
lathe("JarGlass", [(0, 0), (0.6, 0)] + arc(0.98, 0.08, 0.08, -90, 0) + [(1.24, 2.74)]
      + arc(1.21, 2.75, 0.03, 0, 180) + [(1.005, 0.2)] + arc(0.915, 0.19, 0.09, 0, -90) + [(0.5, 0.10), (0, 0.10)])
lathe("JarLid", [(0, 2.79), (1.27, 2.79), (1.27, 2.66)] + arc(1.31, 2.66, 0.04, -180, 0)
      + arc(1.31, 2.88, 0.04, 0, 90) + [(0.9, 2.96), (0.12, 2.98), (0.09, 3.02)]
      + arc(0, 3.14, 0.155, -52, 90, 14))

# ---------- Export ----------
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", use_selection=True, use_active_scene=True,
                          export_vertex_color="ACTIVE", export_apply=True, export_yup=True,
                          export_animations=False, export_cameras=False, export_lights=False)
print("Brain tris:", len(brain.data.polygons), "->", OUT)
for e in EYES:
    print(e[0], tuple(round(v, 3) for v in sc.objects[e[0]].location))

# Licht und Kamera nur für Vorschau in Blender
for nm, loc, en, col in (("Key", (-2.5, -3, 4.5), 260, (1, 1, 1)), ("Rim", (2.5, 2.5, 3), 200, (0.4, 0.6, 1))):
    l = bpy.data.lights.new(nm, "AREA")
    l.energy, l.size, l.color = en, 2, col
    o = bpy.data.objects.new(nm, l)
    o.location = loc
    o.rotation_euler = (Vector((0, 0, 1.3)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    sc.collection.objects.link(o)
if not sc.world:
    sc.world = bpy.data.worlds.new("BrainJar")
