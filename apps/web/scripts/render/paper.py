"""Cut-paper kit for Blender: materials, shapes, table, lights and the render loop.
Every scene is a function that builds its models and returns update(t), t in [0, 1), which poses them.
update(0) and update(1) must match, so the clip loops without a jump."""
import bpy, math, os, random
from mathutils import Vector, Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
SERIF = os.path.join(HERE, "fonts", "SourceSerif4-Semibold.ttf")
SANS = os.path.join(HERE, "fonts", "IBMPlexSans-SemiBold.ttf")
TAU = math.tau


def lin(h):
    """#rrggbb to linear rgba."""
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1,)


HUES = dict(white="#eceae4", mist="#c3c9d6", grey="#8d95a8", orange="#ff5a1f", live="#eceae4", gold="#eeae3a", night="#1b2250", ink="#14171c", deep="#10142e")

HUES_LIN = {k: lin(v)[:3] for k, v in HUES.items()}

# ---------------------------------------------------------------- easing


def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))


def seg(t, a, b):
    """0..1 as t runs from a to b."""
    return clamp((t - a) / (b - a))


def ease(x):
    return x * x * x * (x * (x * 6 - 15) + 10)


def move(t, a, b):
    return ease(seg(t, a, b))


def there_and_back(t, a, b, c, d):
    return move(t, a, b) - move(t, c, d)


def back(x, s=1.4):
    """Ease out with a small overshoot, like card settling."""
    x = clamp(x) - 1
    return x * x * ((s + 1) * x + s) + 1


def mix(a, b, k):
    if isinstance(a, (tuple, list, Vector)):
        return Vector([p + (q - p) * k for p, q in zip(a, b)])
    return a + (b - a) * k


def hop(p, q, k, h):
    """A point on a jump from p to q, height h, k in 0..1."""
    v = mix(p, q, k)
    v.z += 4 * h * k * (1 - k)
    return v

# ---------------------------------------------------------------- materials


_mats = {}


def tint(ob, k):
    """Blend an object that uses paper_live() from white (0) to orange (1)."""
    ob.color = tuple(mix(HUES_LIN["white"], HUES_LIN["orange"], clamp(k))) + (1,)


def paper_live():
    """White card whose colour can change while the clip runs (see tint)."""
    m = paper("live", 1.0)
    if "info" not in m:
        n, l = m.node_tree.nodes, m.node_tree.links
        i = n.new("ShaderNodeObjectInfo")
        l.new(i.outputs["Color"], n["Principled BSDF"].inputs["Base Color"])
        m["info"] = 1
    return m


def paper(hue="white", grain=1.0, glow=0.0):
    key = (hue, grain, glow)
    if key in _mats:
        return _mats[key]
    m = bpy.data.materials.new(f"paper-{hue}")
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    p = n["Principled BSDF"]
    base = lin(HUES.get(hue, hue))
    p.inputs["Roughness"].default_value = 0.92
    p.inputs["Specular IOR Level"].default_value = 0.18
    co = n.new("ShaderNodeTexCoord")
    fib = n.new("ShaderNodeTexNoise")
    fib.inputs["Scale"].default_value = 46
    fib.inputs["Detail"].default_value = 9
    fib.inputs["Roughness"].default_value = 0.72
    big = n.new("ShaderNodeTexNoise")
    big.inputs["Scale"].default_value = 2.2
    big.inputs["Detail"].default_value = 3
    l.new(co.outputs["Object"], fib.inputs["Vector"])
    l.new(co.outputs["Object"], big.inputs["Vector"])
    ramp = n.new("ShaderNodeMix")
    ramp.data_type = "RGBA"
    ramp.inputs["A"].default_value = tuple(c * 0.86 for c in base[:3]) + (1,)
    ramp.inputs["B"].default_value = tuple(min(1, c * 1.06) for c in base[:3]) + (1,)
    l.new(big.outputs["Fac"], ramp.inputs["Factor"])
    l.new(ramp.outputs["Result"], p.inputs["Base Color"])
    b = n.new("ShaderNodeBump")
    b.inputs["Strength"].default_value = 0.16 * grain
    b.inputs["Distance"].default_value = 0.02
    l.new(fib.outputs["Fac"], b.inputs["Height"])
    l.new(b.outputs["Normal"], p.inputs["Normal"])
    if glow:
        p.inputs["Emission Color"].default_value = base
        p.inputs["Emission Strength"].default_value = glow
    _mats[key] = m
    return m

# ---------------------------------------------------------------- shapes


def link(ob, parent=None):
    bpy.context.scene.collection.objects.link(ob)
    if parent:
        ob.parent = parent
    return ob


def empty(loc=(0, 0, 0), parent=None):
    e = bpy.data.objects.new("pivot", None)
    e.location = loc
    return link(e, parent)


def sheet(outline, thick=0.05, hue="white", holes=(), parent=None, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.008, smooth=None, mat=None):
    """A flat shape cut from card. outline and holes are lists of (x, y). It stands on its local XY plane."""
    cu = bpy.data.curves.new("sheet", "CURVE")
    cu.dimensions = "2D"
    cu.fill_mode = "BOTH"
    cu.extrude = max(0.001, thick / 2 - bevel)
    cu.bevel_depth = bevel
    cu.bevel_resolution = 1
    cu.offset = -bevel
    for pts in (outline, *holes):
        s = cu.splines.new("POLY")
        s.points.add(len(pts) - 1)
        for q, (x, y) in zip(s.points, pts):
            q.co = (x, y, 0, 1)
        s.use_cyclic_u = True
    cu.materials.append(mat or paper(hue))
    ob = bpy.data.objects.new("sheet", cu)
    ob.location, ob.rotation_euler = loc, rot
    return link(ob, parent)


def ring(r, n=72, cx=0, cy=0, a0=0, a1=TAU):
    full = abs(a1 - a0 - TAU) < 1e-6
    m = n if full else n + 1
    return [(cx + r * math.cos(a0 + (a1 - a0) * i / n), cy + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(m)]


def rrect(w, h, r=0.08, n=7, cx=0, cy=0):
    r = min(r, w / 2, h / 2)
    out = []
    for sx, sy, a in ((1, 1, 0), (-1, 1, TAU / 4), (-1, -1, TAU / 2), (1, -1, TAU * 3 / 4)):
        out += ring(r, n, cx + sx * (w / 2 - r), cy + sy * (h / 2 - r), a, a + TAU / 4)
    return out


def block(w, d, h, hue="white", loc=(0, 0, 0), parent=None, bevel=0.03, rot=(0, 0, 0), mat=None):
    """A closed card box. loc is the centre of its base."""
    me = bpy.data.meshes.new("block")
    x, y = w / 2, d / 2
    v = [(-x, -y, 0), (x, -y, 0), (x, y, 0), (-x, y, 0), (-x, -y, h), (x, -y, h), (x, y, h), (-x, y, h)]
    f = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    me.from_pydata(v, [], f)
    me.materials.append(mat or paper(hue))
    ob = bpy.data.objects.new("block", me)
    ob.location, ob.rotation_euler = loc, rot
    if bevel:
        b = ob.modifiers.new("b", "BEVEL")
        b.width, b.segments = bevel, 2
    return link(ob, parent)


def mesh(verts, faces, hue="white", thick=0.03, loc=(0, 0, 0), parent=None, smooth=False, mat=None, bevel=0.0):
    """Any folded shape. Faces are given thickness, like card."""
    me = bpy.data.meshes.new("fold")
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.materials.append(mat or paper(hue))
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    ob = bpy.data.objects.new("fold", me)
    ob.location = loc
    if thick:
        s = ob.modifiers.new("s", "SOLIDIFY")
        s.thickness, s.offset = thick, 0
    if bevel:
        b = ob.modifiers.new("b", "BEVEL")
        b.width, b.segments = bevel, 2
    return link(ob, parent)


def ball(r=0.3, hue="orange", loc=(0, 0, 0), parent=None):
    """A faceted paper ball: panels with visible seams."""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=r, location=loc)
    ob = bpy.context.object
    ob.data.materials.append(paper(hue))
    for p in ob.data.polygons:
        p.use_smooth = False
    if parent:
        ob.parent = parent
    return ob


def text(s, size=0.4, hue="ink", loc=(0, 0, 0), rot=(0, 0, 0), parent=None, font=SERIF, align="CENTER", depth=0.004, mat=None):
    cu = bpy.data.curves.new("text", "FONT")
    cu.body, cu.size, cu.extrude = s, size, depth
    cu.align_x, cu.align_y = align, "CENTER"
    cu.font = next((f for f in bpy.data.fonts if f.filepath == font), None) or bpy.data.fonts.load(font)
    cu.materials.append(mat or paper(hue, 0.3))
    ob = bpy.data.objects.new("text", cu)
    ob.location, ob.rotation_euler = loc, rot
    return link(ob, parent)

# ---------------------------------------------------------------- stage


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _mats.clear()


def stage(cam=(0, -9, 4.2), look=(0, 0, 0.9), lens=50, key=1.0, table="#363a52", dof=None, fstop=4.0, wall=True):
    """Midnight paper table that curves up into a midnight wall, one soft key from the left, a cool fill."""
    sc = bpy.context.scene
    n = 40
    prof = [(-14, 0), (5, 0)] + [(5 + 5 * math.sin(a), 5 - 5 * math.cos(a)) for a in [i / n * TAU / 4 for i in range(1, n + 1)]] + [(10, 22)]
    vs, fs = [], []
    for y, z in prof:
        vs += [(-26, y, z), (26, y, z)]
    for i in range(len(prof) - 1):
        fs.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
    mesh(vs, fs, thick=0, smooth=True, mat=paper(table, 0.8))
    def area(loc, at, size, watt, col):
        L = bpy.data.lights.new("a", "AREA")
        L.shape, L.size, L.energy, L.color = "DISK", size, watt, col
        o = bpy.data.objects.new("a", L)
        o.location = loc
        o.rotation_euler = (Vector(at) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        link(o)
        return o
    area((-5.5, -4.5, 8), (0, 0, 0.8), 2.2, 960 * key, (1, 0.955, 0.89))
    area((7, -3, 4), (0, 0, 1), 5, 130 * key, (0.78, 0.84, 1))
    area((2.5, 6, 7), (0, 0, 1), 3, 260 * key, (0.84, 0.88, 1))
    w = bpy.data.worlds.new("w")
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = lin("#474d6e")
    w.node_tree.nodes["Background"].inputs[1].default_value = 0.34
    sc.world = w
    c = bpy.data.cameras.new("cam")
    c.lens = lens
    o = link(bpy.data.objects.new("cam", c))
    sc.camera = o
    aim(o, cam, look)
    if dof is not None:
        c.dof.use_dof = True
        c.dof.focus_distance = dof
        c.dof.aperture_fstop = fstop
    return o


def aim(cam, loc, look):
    cam.location = loc
    cam.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()


def setup(w, h, samples):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    pr = bpy.context.preferences.addons["cycles"].preferences
    pr.compute_device_type = "METAL"
    pr.get_devices()
    for d in pr.devices:
        d.use = d.type == "METAL"
    sc.cycles.device = "GPU"
    sc.cycles.samples = samples
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.02
    sc.cycles.use_denoising = True
    sc.cycles.denoiser = "OPENIMAGEDENOISE"
    # The GPU denoiser needs 4-5 GB more than this one for the same picture.
    sc.cycles.denoising_use_gpu = False
    sc.cycles.denoising_quality = "BALANCED"
    sc.cycles.max_bounces = 5
    sc.cycles.diffuse_bounces = 3
    sc.render.use_persistent_data = True
    sc.render.resolution_x, sc.render.resolution_y = w, h
    sc.render.image_settings.file_format = "PNG"
    sc.view_settings.view_transform = "Khronos PBR Neutral"
    sc.view_settings.look = "None"
