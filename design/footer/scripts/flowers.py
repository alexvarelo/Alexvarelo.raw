"""Models the footer's flowers and renders each one, seen from several sides, with no background.

blender -b -P flowers.py -- <out dir> [samples] [size]
Then `python3 flowers_atlas.py <out dir> <public/footer>` packs them in one picture.
"""
import bpy, sys, math, random
from math import pi, sin, cos, radians
from mathutils import Vector, Matrix

out, *rest = sys.argv[sys.argv.index("--") + 1:]
samples = int(rest[0]) if rest else 48
size = int(rest[1]) if len(rest) > 1 else 420
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene


def material(name, rough, glow, bump=0.0):
    """Colour from the mesh; `glow` = how much light goes through, as in a petal against the sun."""
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; N = nt.nodes; L = nt.links
    b = N["Principled BSDF"]; b.inputs["Roughness"].default_value = rough
    b.inputs["Specular IOR Level"].default_value = 0.25
    a = N.new("ShaderNodeVertexColor"); a.layer_name = "Col"
    L.new(a.outputs[0], b.inputs["Base Color"])
    t = N.new("ShaderNodeBsdfTranslucent"); L.new(a.outputs[0], t.inputs[0])
    mix = N.new("ShaderNodeMixShader"); mix.inputs[0].default_value = glow
    L.new(b.outputs[0], mix.inputs[1]); L.new(t.outputs[0], mix.inputs[2])
    L.new(mix.outputs[0], N["Material Output"].inputs[0])
    return m

PETAL = material("petal", 0.55, 0.42)
DISC = material("disc", 0.7, 0.12)
GREEN = material("green", 0.5, 0.3)


def mesh(name, V, F, C, m, parent, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V], [], F); me.update()
    col = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
    for i, c in enumerate(C): col.data[i].color = (*c, 1)
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o)
    me.materials.append(m); o.parent = parent
    if smooth: me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    return o

mixc = lambda a, b, t: tuple(x + (y - x) * t for x, y in zip(a, b))
clamp = lambda t: max(0.0, min(1.0, t))


def petal(rng, ang, length, width, lift, droop, base, tip, r0, V, F, C, cup=0.05, notch=0.035, up=0.0):
    n, m = 26, 10; o = len(V)
    twist = rng.uniform(-0.16, 0.16); bend = rng.uniform(-0.09, 0.09); shade = rng.uniform(0.93, 1.03)
    for i in range(n + 1):
        t = 1 - (1 - i / n) ** 1.9                  # finer towards the round tip
        w = width * (0.30 + 0.70 * sin(pi * t * 0.62)) * math.sqrt(max(0.0, 1 - t ** 7))
        for j in range(m + 1):
            s = j / m * 2 - 1
            r = r0 + length * t * (1 - notch * (1 - cos(3 * pi * s)) * 0.5 * t ** 6 - 0.05 * s * s * t ** 4)
            y = s * w
            z = up + lift * t - droop * t * t + cup * s * s * sin(pi * t) - 0.010 * cos(5 * pi * s) * sin(pi * min(1, t * 1.05)) * (1 - 0.4 * abs(s))
            z += twist * s * w * t
            y += bend * t * t * length
            V.append((r * cos(ang) - y * sin(ang), r * sin(ang) + y * cos(ang), z))
            groove = 1 - 0.07 * (0.5 + 0.5 * cos(5 * pi * s)) * sin(pi * t)
            C.append(tuple(clamp(c * groove * shade) for c in mixc(base, tip, clamp(t * 1.5 - 0.1))))
    for i in range(n):
        for j in range(m):
            a = o + i * (m + 1) + j
            F.append((a, a + 1, a + m + 2, a + m + 1))


def ball(c, r, col, V, F, C, seg=8, rings=5, squash=1.0):
    o = len(V)
    for i in range(rings + 1):
        th = pi * i / rings
        for j in range(seg):
            ph = 2 * pi * j / seg
            V.append((c[0] + r * sin(th) * cos(ph), c[1] + r * sin(th) * sin(ph), c[2] + r * squash * cos(th)))
            C.append(mixc(tuple(x * 0.55 for x in col), col, clamp(0.5 + cos(th) * 0.7)))
    for i in range(rings):
        for j in range(seg):
            k = (j + 1) % seg
            F.append((o + i * seg + j, o + (i + 1) * seg + j, o + (i + 1) * seg + k, o + i * seg + k))


def daisy(seed, base, tip, petals=17, length=1.04, width=0.15, lift=0.16, droop=0.2, disc=0.3, open_=1.0, dcol=((0.95, 0.52, 0.02), (0.98, 0.72, 0.05)), dome=0.55):
    rng = random.Random(seed)
    root = bpy.data.objects.new("root", None); sc.collection.objects.link(root)
    V, F, C = [], [], []
    for layer, z in ((0, -0.035), (1, 0.0)):
        for i in range(petals):
            if rng.random() < 0.03: continue
            a = 2 * pi * (i + layer * 0.5) / petals + rng.uniform(-0.05, 0.05)
            petal(rng, a, length * rng.uniform(0.9, 1.05) * (1 if layer else 1.02), width * rng.uniform(0.88, 1.1),
                  lift * rng.uniform(0.6, 1.4) + (1 - open_) * 1.3, droop * rng.uniform(0.5, 1.5), base, tip, disc * 0.8, V, F, C, up=z)
        petals_ = petals
    mesh("petals", V, F, C, PETAL, root)
    V, F, C = [], [], []
    n = 330
    for i in range(n):
        q = math.sqrt((i + 0.5) / n); a = i * 2.39996
        r = disc * q; z = 0.03 + disc * dome * math.sqrt(max(0, 1 - q * q * 0.96)) - (0.05 * math.exp(-(q / 0.28) ** 2))
        ball((r * cos(a), r * sin(a), z), disc * rng.uniform(0.052, 0.07) * (0.8 + 0.35 * q), mixc(dcol[1], dcol[0], q ** 1.5), V, F, C, squash=1.35)
    ball((0, 0, 0.0), disc * 0.97, tuple(c * 0.5 for c in dcol[0]), V, F, C, 32, 16, squash=dome)
    mesh("disc", V, F, C, DISC, root)
    calyx(root, disc)
    return root


def calyx(root, disc, g=((0.10, 0.22, 0.04), (0.2, 0.36, 0.08))):
    V, F, C = [], [], []
    prof = [(disc * 0.8, -0.05), (disc * 0.78, -0.11), (disc * 0.5, -0.2), (0.075, -0.27), (0.045, -0.36), (0.04, -0.8)]
    for r, z in prof:
        for j in range(32):
            a = 2 * pi * j / 32; q = r * (1 + 0.05 * cos(a * 16))
            V.append((q * cos(a), q * sin(a), z)); C.append(mixc(g[0], g[1], (j % 2) * 0.7))
    for i in range(len(prof) - 1):
        for j in range(32):
            k = (j + 1) % 32; F.append((i * 32 + j, i * 32 + k, (i + 1) * 32 + k, (i + 1) * 32 + j))
    mesh("calyx", V, F, C, GREEN, root)


def bud(seed, col):
    """A round, half-open one."""
    rng = random.Random(seed)
    root = bpy.data.objects.new("root", None); sc.collection.objects.link(root)
    V, F, C = [], [], []
    for i in range(260):
        q = (i + 0.5) / 260; a = i * 2.39996; th = q * pi * 0.62
        ball((0.36 * sin(th) * cos(a), 0.36 * sin(th) * sin(a), 0.36 * cos(th)), 0.036, mixc(col[1], col[0], q), V, F, C, squash=1.2)
    ball((0, 0, 0), 0.36, tuple(c * 0.6 for c in col[0]), V, F, C, 32, 16)
    mesh("ball", V, F, C, DISC, root)
    V, F, C = [], [], []
    for i in range(15):
        petal(rng, 2 * pi * i / 15 + rng.uniform(-.1, .1), 0.34, 0.1, 0.34, 0.1, (0.95, 0.6, 0.05), (1, 0.8, 0.15), 0.27, V, F, C, up=-0.14)
    mesh("collar", V, F, C, PETAL, root); calyx(root, 0.27)
    return root


def small(seed, base, tip, n=5, width=0.36, length=0.62, eye=(0.98, 0.8, 0.2)):
    """Five round petals, like a forget-me-not or a buttercup."""
    rng = random.Random(seed)
    root = bpy.data.objects.new("root", None); sc.collection.objects.link(root)
    V, F, C = [], [], []
    for i in range(n):
        petal(rng, 2 * pi * i / n + rng.uniform(-.06, .06), length * rng.uniform(.93, 1.05), width, 0.22, 0.14, base, tip, 0.06, V, F, C, cup=0.16, notch=0.02, up=(i % 2) * 0.02)
    mesh("petals", V, F, C, PETAL, root)
    V, F, C = [], [], []
    for i in range(40):
        q = math.sqrt((i + .5) / 40); a = i * 2.39996
        ball((0.15 * q * cos(a), 0.15 * q * sin(a), 0.1 - 0.05 * q), 0.026, eye, V, F, C, squash=1.6)
    mesh("eye", V, F, C, DISC, root); calyx(root, 0.12)
    return root


def leaf(seed):
    """A feathery daisy leaf, growing upwards."""
    rng = random.Random(seed)
    root = bpy.data.objects.new("root", None); sc.collection.objects.link(root)
    V, F, C = [], [], []
    def blade(p, ang, L, w):
        o = len(V)
        for i in range(9):
            t = i / 8; q = w * sin(pi * (0.12 + 0.88 * t)) + 0.004
            c = Vector((p[0] + sin(ang + t * .25) * L * t, p[1] - 0.12 * t * t * L, p[2] + cos(ang + t * .25) * L * t))
            side = Vector((cos(ang), 0, -sin(ang)))
            for s in (-1, 0, 1):
                v = c + side * s * q; V.append((v.x, v.y + (0.35 * q if s else 0), v.z))
                C.append(mixc((0.07, 0.2, 0.03), (0.26, 0.5, 0.1), t * .7 + (0.2 if s == 0 else 0)))
        for i in range(8):
            for j in range(2): a = o + i * 3 + j; F.append((a, a + 1, a + 4, a + 3))
    blade((0, 0, -1), 0.03, 2.1, 0.035)
    for i in range(15):
        t = i / 15; z = -0.8 + 1.65 * t
        for s in (-1, 1):
            at = (z + 1) / 2.1
            blade((sin(0.03 + at * .25) * 2.1 * at, -0.25 * at * at, z + rng.uniform(-.05, .05)), s * rng.uniform(0.75, 1.0), (0.62 - 0.36 * t) * rng.uniform(.8, 1.15), 0.034)
    mesh("leaf", V, F, C, GREEN, root)
    return root

# ---------------------------------------------------------------- light and camera
def sun(rot, power, col, angle):
    d = bpy.data.lights.new("s", "SUN"); d.energy = power; d.color = col; d.angle = radians(angle)
    o = bpy.data.objects.new("s", d); sc.collection.objects.link(o); o.rotation_euler = rot
sun((radians(52), 0, radians(-38)), 3.3, (1, 0.95, 0.86), 4)            # in front, from the upper left
sun((radians(-58), 0, radians(-25)), 2.4, (1, 0.93, 0.8), 6)           # behind: light through the petals
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (0.55, 0.72, 1.0, 1)
w.node_tree.nodes["Background"].inputs[1].default_value = 0.62
cam = bpy.data.cameras.new("c"); cam.type = "ORTHO"; cam.ortho_scale = 2.9
co = bpy.data.objects.new("c", cam); sc.collection.objects.link(co); sc.camera = co
co.location = (0, -10, 0); co.rotation_euler = (pi / 2, 0, 0)
r = sc.render; r.engine = "CYCLES"; r.resolution_x = r.resolution_y = size; r.film_transparent = True
r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGBA"
try:
    p = bpy.context.preferences.addons["cycles"].preferences; p.compute_device_type = "METAL"; p.get_devices()
    for d in p.devices: d.use = True
    sc.cycles.device = "GPU"
except Exception as e: print("CPU", e)
sc.cycles.samples = samples; sc.cycles.use_denoising = True
sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"

WHITE = ((0.80, 0.82, 0.74), (0.90, 0.90, 0.90)); PINK = ((0.93, 0.62, 0.72), (0.86, 0.23, 0.45)); ROSE = ((0.90, 0.80, 0.82), (0.90, 0.46, 0.62))
CORAL = ((0.95, 0.55, 0.3), (0.92, 0.27, 0.16)); BLUE = ((0.75, 0.85, 0.98), (0.10, 0.25, 0.80)); YELLOW = ((0.95, 0.6, 0.03), (0.98, 0.74, 0.06))
YEL = ((0.9, 0.5, 0.02), (0.98, 0.75, 0.08))
# name, builder, how far it leans back from facing us (90 = seen from the side), and to which side
LIST = [
    ("white-a", lambda: daisy(1, *WHITE), 34, -14), ("white-b", lambda: daisy(2, *WHITE, droop=0.34), 58, 20),
    ("white-c", lambda: daisy(3, *WHITE, petals=18), 12, 8), ("white-d", lambda: daisy(4, *WHITE, lift=0.34, open_=0.8), 80, -16),
    ("pink-a", lambda: daisy(5, *PINK, petals=15, width=0.17), 30, 12), ("pink-b", lambda: daisy(6, *PINK, petals=15, width=0.17, droop=0.38), 62, -18),
    ("rose-a", lambda: daisy(7, *ROSE, petals=17, width=0.155), 42, 18), ("rose-b", lambda: daisy(8, *ROSE, petals=17, lift=0.36, open_=0.78), 78, 12),
    ("coral", lambda: daisy(9, *CORAL, petals=15, width=0.17, length=0.96), 48, -10), ("bud", lambda: bud(10, YEL), 66, 8),
    ("blue-a", lambda: small(11, *BLUE), 26, 10), ("blue-b", lambda: small(12, *BLUE), 58, -14),
    ("yellow", lambda: small(13, *YELLOW, eye=(0.95, 0.6, 0.05), width=0.4), 46, 10), ("leaf", lambda: leaf(14), None, 0),
]
only = rest[2].split(",") if len(rest) > 2 else None
for name, make, back, side in LIST:
    if only and name not in only: continue
    o = make()
    if back is not None:
        # the flower looks up (+Z); turn it towards the camera (-Y) and then lean it sideways
        o.matrix_world = Matrix.Rotation(radians(side), 4, "Y") @ Matrix.Rotation(radians(90 - back), 4, "X") @ Matrix.Rotation(random.Random(name).uniform(0, 6), 4, "Z")
    r.filepath = f"{out}/{name}.png"
    bpy.ops.render.render(write_still=True)
    for c in list(o.children): bpy.data.objects.remove(c, do_unlink=True)
    bpy.data.objects.remove(o, do_unlink=True)
