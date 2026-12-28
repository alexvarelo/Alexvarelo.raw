"""Rolling grass hills for the footer, with no sky: `front` hides the foot of the big name and
`back` stands behind it.

blender -b -P hills.py -- <out dir> [samples] [width] [front|back]
"""
import bpy, sys
from math import radians, exp, sin
from mathutils import Vector

out, *rest = sys.argv[sys.argv.index("--") + 1:]
samples = int(rest[0]) if rest else 48
width = int(rest[1]) if len(rest) > 1 else 2600
which = rest[2:] or ["front", "back"]

bump = lambda x, c, s: exp(-((x - c) / s) ** 2)
def front(x, y):
    crest = 2.5 + 0.9 * bump(x, -17, 7) + 0.95 * bump(x, 0.5, 5.5) + 0.35 * bump(x, 16, 5)
    z = crest * bump(y, 0.6 * sin(x * 0.2), 8.5)
    return z + 1.9 * bump(x, -3.5, 8.5) * bump(y, -14.5, 4.2) + 0.09 * sin(x * 0.9 + y * 0.5) + 0.07 * sin(y * 1.3 - x * 0.4)
def back(x, y):
    return (2.7 * bump(x, -8.2, 5.5) + 2.3 * bump(x, 10.5, 6.0) + 0.4) * bump(y, 9, 6) + 0.06 * sin(x * 1.1 + y)


def scene(fn, y0, y1, count, seed):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    nx, ny, half = 220, 130, 21
    V = [(-half + 2 * half * i / nx, y0 + (y1 - y0) * j / ny) for j in range(ny + 1) for i in range(nx + 1)]
    V = [(x, y, fn(x, y)) for x, y in V]
    F = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
    me = bpy.data.meshes.new("land"); me.from_pydata(V, [], F); me.polygons.foreach_set("use_smooth", [True] * len(F))
    land = bpy.data.objects.new("land", me); sc.collection.objects.link(land)

    def grass(name, dark, light, blade):
        m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links
        b = N["Principled BSDF"]; b.inputs["Roughness"].default_value = 0.6; b.inputs["Specular IOR Level"].default_value = 0.2
        geo = N.new("ShaderNodeNewGeometry")
        def noise(scale):
            n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = 4
            L.new(geo.outputs["Position"], n.inputs["Vector"]); return n.outputs["Fac"]
        patch = N.new("ShaderNodeMapRange"); patch.inputs[1].default_value = .35; patch.inputs[2].default_value = .65
        L.new(noise(0.35), patch.inputs[0])
        tint = N.new("ShaderNodeMix"); tint.data_type = "RGBA"
        tint.inputs[6].default_value = (*light[0], 1); tint.inputs[7].default_value = (*light[1], 1); L.new(patch.outputs[0], tint.inputs[0])
        col = tint.outputs[2]
        if blade:
            h = N.new("ShaderNodeHairInfo"); mix = N.new("ShaderNodeMix"); mix.data_type = "RGBA"
            mix.inputs[6].default_value = (*dark, 1); L.new(h.outputs["Intercept"], mix.inputs[0]); L.new(col, mix.inputs[7]); col = mix.outputs[2]
            hsv = N.new("ShaderNodeHueSaturation"); r = N.new("ShaderNodeMapRange"); r.inputs[3].default_value = .7; r.inputs[4].default_value = 1.25
            L.new(h.outputs["Random"], r.inputs[0]); L.new(r.outputs[0], hsv.inputs["Value"]); L.new(col, hsv.inputs["Color"]); col = hsv.outputs[0]
            t = N.new("ShaderNodeBsdfTranslucent"); L.new(col, t.inputs[0]); s = N.new("ShaderNodeMixShader"); s.inputs[0].default_value = .35
            L.new(b.outputs[0], s.inputs[1]); L.new(t.outputs[0], s.inputs[2]); L.new(s.outputs[0], N["Material Output"].inputs[0])
            L.new(col, b.inputs["Base Color"])
        else: b.inputs["Base Color"].default_value = (*dark, 1)
        me.materials.append(m)
    LIGHT = ((0.17, 0.46, 0.04), (0.33, 0.60, 0.06))
    grass("soil", (0.03, 0.08, 0.012), LIGHT, False); grass("blade", (0.05, 0.17, 0.02), LIGHT, True)

    land.modifiers.new("g", "PARTICLE_SYSTEM"); ps = land.particle_systems[0]; ps.seed = seed; p = ps.settings
    p.type = "HAIR"; p.count = count; p.hair_length = 0.17; p.hair_step = 3; p.use_advanced_hair = True
    p.brownian_factor = 0.055; p.child_type = "INTERPOLATED"; p.rendered_child_count = 28
    p.child_length = 1; p.roughness_1 = 0.03; p.roughness_endpoint = 0.05; p.roughness_2 = 0.03; p.clump_factor = 0.25
    p.root_radius = 0.9; p.tip_radius = 0.1; p.radius_scale = 0.012; p.material = 2; p.render_step = 3

    d = bpy.data.lights.new("sun", "SUN"); d.energy = 7.5; d.color = (1, 0.94, 0.82); d.angle = radians(2)
    o = bpy.data.objects.new("sun", d); sc.collection.objects.link(o); o.rotation_euler = Vector((0.80, 0.30, -0.42)).to_track_quat("-Z", "Y").to_euler()
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.42, 0.68, 1, 1); w.node_tree.nodes["Background"].inputs[1].default_value = 0.75
    cam = bpy.data.cameras.new("c"); co = bpy.data.objects.new("c", cam); sc.collection.objects.link(co); sc.camera = co
    co.location = (0, -44, 8.5); co.rotation_euler = (Vector((0, 0, 1.0)) - co.location).to_track_quat("-Z", "Y").to_euler()
    cam.sensor_width = 36; cam.lens = 36 * 44.6 / 30           # 30 m across at the crest
    r = sc.render; r.engine = "CYCLES"; r.resolution_x = width; r.resolution_y = round(width * 0.36); r.film_transparent = True
    r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGBA"
    pr = bpy.context.preferences.addons["cycles"].preferences; pr.compute_device_type = "METAL"; pr.get_devices()
    for dv in pr.devices: dv.use = True
    sc.cycles.device = "GPU"; sc.cycles.samples = samples; sc.cycles.use_denoising = False
    sc.view_settings.view_transform = "Standard"
    return sc

for name in which:
    sc = scene(*((front, -24, 8, 60000, 1) if name == "front" else (back, 1, 16, 26000, 2)))
    sc.render.filepath = f"{out}/{name}.png"; bpy.ops.render.render(write_still=True)
