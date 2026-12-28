"""The scroll film: one long take (t = 0..1, not a loop) on a dark oiled table in a midnight room.
Ceramic token blocks, copper rods, one warm lamp, orange light inside whatever is live.

The five beats sit at the fractions home-v6/film.tsx asks for: tokens .17, numbers and map .38,
context .61, scores .78, the pick .97."""
import math, os, random
import bpy
from mathutils import Vector
from paper import TAU, SERIF, SANS, lin, link, mesh, empty, move, seg, clamp, ease, back, mix, hop, aim

TALL = os.environ.get("TALL") == "1"
UP = (TAU / 4, 0, 0)
# The page behind the film is #121633. The view transform pulls dark colours down, so ask for more.
ROOM = "#323549"

WORDS = [("Sun", 1.02), ("flowers", 1.84), ("make", 1.36), ("food", 1.22), ("from", 1.28)]
NEXT = [("sunlight", .58, 58), ("light", .19, 19), ("water", .12, 12), ("soil", .02, 2)]
H, D = .9, .36   # a token block

# ---------------------------------------------------------------- materials


def mat(name, color, rough=.4, metal=0.0, **more):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = lin(color)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    for k, v in more.items():
        p.inputs[k.replace("_", " ")].default_value = v
    return m


def glow(name, color, k):
    return mat(name, "#000000", .5, Emission_Color=lin(color), Emission_Strength=k, Specular_IOR_Level=0)


def live(name, cold, rough, **more):
    """A block that can light from inside: set ob.color = (k, 0, 0, 1), k in 0..1."""
    m = mat(name, cold, rough, Coat_Weight=.4, Coat_Roughness=.15, **more)
    n, l = m.node_tree.nodes, m.node_tree.links
    p = n["Principled BSDF"]
    info, sep = n.new("ShaderNodeObjectInfo"), n.new("ShaderNodeSeparateColor")
    l.new(info.outputs["Color"], sep.inputs[0])
    k = sep.outputs["Red"]
    base = n.new("ShaderNodeMix")
    base.data_type = "RGBA"
    base.inputs["A"].default_value = lin(cold)
    base.inputs["B"].default_value = lin("#7a3410")
    l.new(k, base.inputs["Factor"])
    l.new(base.outputs["Result"], p.inputs["Base Color"])
    # the heart is pale, the edges deep orange
    lw = n.new("ShaderNodeLayerWeight")
    co = n.new("ShaderNodeTexCoord")
    dist = n.new("ShaderNodeVectorMath")
    dist.operation = "DISTANCE"
    flat = n.new("ShaderNodeVectorMath")
    flat.operation = "MULTIPLY"
    flat.inputs[1].default_value = (1, 0, 1)
    l.new(co.outputs["Generated"], flat.inputs[0])
    l.new(flat.outputs[0], dist.inputs[0])
    dist.inputs[1].default_value = (.5, 0, .5)
    ramp = n.new("ShaderNodeValToRGB")
    els = ramp.color_ramp.elements
    els.new(.5)
    for e, (at, c) in zip(els, ((.08, "#ffd08c"), (.36, "#ff9440"), (.62, "#d9501a"))):
        e.position, e.color = at, lin(c)
    l.new(dist.outputs["Value"], ramp.inputs["Fac"])
    l.new(ramp.outputs["Color"], p.inputs["Emission Color"])
    s = n.new("ShaderNodeMath")
    s.operation = "MULTIPLY"
    s.inputs[1].default_value = .92
    l.new(k, s.inputs[0])
    l.new(s.outputs[0], p.inputs["Emission Strength"])
    return m


def wood():
    """Dark oiled wood: long grain, planks, a soft sheen, fading into the room far off."""
    m = mat("wood", "#1c110c", .3, Specular_IOR_Level=.45)
    n, l = m.node_tree.nodes, m.node_tree.links
    p = n["Principled BSDF"]
    geo = n.new("ShaderNodeNewGeometry")

    def noise(scale, stretch, detail=6):
        mp = n.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = stretch
        l.new(geo.outputs["Position"], mp.inputs["Vector"])
        t = n.new("ShaderNodeTexNoise")
        t.inputs["Scale"].default_value = scale
        t.inputs["Detail"].default_value = detail
        t.inputs["Roughness"].default_value = .65
        l.new(mp.outputs["Vector"], t.inputs["Vector"])
        return t.outputs["Fac"]

    grain = noise(1.0, (.22, 4.5, 1))
    plank = n.new("ShaderNodeTexWhiteNoise")
    plank.noise_dimensions = "1D"
    sep = n.new("ShaderNodeSeparateXYZ")
    l.new(geo.outputs["Position"], sep.inputs[0])
    row = n.new("ShaderNodeMath")
    row.operation = "MULTIPLY"
    row.inputs[1].default_value = .55
    l.new(sep.outputs["Y"], row.inputs[0])
    fl = n.new("ShaderNodeMath")
    fl.operation = "FLOOR"
    l.new(row.outputs[0], fl.inputs[0])
    l.new(fl.outputs[0], plank.inputs["W"])
    both = n.new("ShaderNodeMath")
    both.operation = "MULTIPLY_ADD"
    both.inputs[1].default_value = .12
    l.new(plank.outputs["Value"], both.inputs[0])
    l.new(grain, both.inputs[2])
    ramp = n.new("ShaderNodeValToRGB")
    els = ramp.color_ramp.elements
    els.new(.5)
    for e, (at, c) in zip(els, ((.4, "#120b0a"), (.57, "#24150e"), (.74, "#3a2216"))):
        e.position, e.color = at, lin(c)
    l.new(both.outputs[0], ramp.inputs["Fac"])
    l.new(ramp.outputs["Color"], p.inputs["Base Color"])
    rough = n.new("ShaderNodeMapRange")
    rough.inputs["From Min"].default_value, rough.inputs["From Max"].default_value = .35, .65
    rough.inputs["To Min"].default_value, rough.inputs["To Max"].default_value = .22, .42
    l.new(noise(.7, (1, 2, 1), 3), rough.inputs["Value"])
    l.new(rough.outputs["Result"], p.inputs["Roughness"])
    bump = n.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = .12
    bump.inputs["Distance"].default_value = .02
    l.new(noise(3, (.3, 6, 1), 8), bump.inputs["Height"])
    l.new(bump.outputs["Normal"], p.inputs["Normal"])
    # far off, the table is the room
    far = n.new("ShaderNodeMapRange")
    far.interpolation_type = "SMOOTHSTEP"
    far.inputs["From Min"].default_value, far.inputs["From Max"].default_value = 5.5, 17
    l.new(sep.outputs["Y"], far.inputs["Value"])
    air = n.new("ShaderNodeEmission")
    air.inputs["Color"].default_value = lin(ROOM)
    out = n["Material Output"]
    mx = n.new("ShaderNodeMixShader")
    l.new(far.outputs["Result"], mx.inputs["Fac"])
    l.new(p.outputs["BSDF"], mx.inputs[1])
    l.new(air.outputs[0], mx.inputs[2])
    l.new(mx.outputs[0], out.inputs["Surface"])
    return m


# ---------------------------------------------------------------- shapes


def box(w, d, h, m, loc=(0, 0, 0), parent=None, bevel=.05):
    """loc is the centre of its base."""
    me = bpy.data.meshes.new("box")
    x, y = w / 2, d / 2
    v = [(-x, -y, 0), (x, -y, 0), (x, y, 0), (-x, y, 0), (-x, -y, h), (x, -y, h), (x, y, h), (-x, y, h)]
    me.from_pydata(v, [], [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])
    me.materials.append(m)
    ob = bpy.data.objects.new("box", me)
    ob.location = loc
    if bevel:
        for p in me.polygons:
            p.use_smooth = True
        b = ob.modifiers.new("b", "BEVEL")
        b.width, b.segments, b.harden_normals = bevel, 4, True
    return link(ob, parent)


_meshes = {}


def round_mesh(kind, r, m):
    key = (kind, r, m.name)
    if key not in _meshes:
        if kind == "rod":   # one unit long, from z 0 to 1: stretch with scale.z
            n = 20
            v = [(r * math.cos(i / n * TAU), r * math.sin(i / n * TAU), z) for z in (0, 1) for i in range(n)]
            f = [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)] + [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]
            me = bpy.data.meshes.new("rod")
            me.from_pydata(v, [], f)
            for p in me.polygons[:n]:
                p.use_smooth = True
        else:
            bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20, radius=r)
            o = bpy.context.object
            bpy.ops.object.shade_smooth()
            me = o.data
            bpy.data.objects.remove(o)
        me.materials.append(m)
        _meshes[key] = me
    return _meshes[key]


def rod(m, r=.022, parent=None):
    return link(bpy.data.objects.new("rod", round_mesh("rod", r, m)), parent)


def ball(m, r, loc=(0, 0, 0), parent=None):
    o = bpy.data.objects.new("ball", round_mesh("ball", r, m))
    o.location = loc
    return link(o, parent)


def span(o, a, b, u=1.0):
    """Lay a rod from a towards b, the fraction u of the way."""
    v = Vector(b) - Vector(a)
    o.hide_render = u < .02 or v.length < .05
    o.location = a
    o.rotation_euler = v.to_track_quat("Z", "Y").to_euler()
    o.scale = (1, 1, max(.001, v.length * u))


def text(s, size, m, loc=(0, 0, 0), parent=None, font=SERIF):
    cu = bpy.data.curves.new("text", "FONT")
    cu.body, cu.size, cu.extrude = s, size, .004
    cu.align_x, cu.align_y = "CENTER", "CENTER"
    cu.font = next((f for f in bpy.data.fonts if f.filepath == font), None) or bpy.data.fonts.load(font)
    cu.materials.append(m)
    ob = bpy.data.objects.new("text", cu)
    ob.location, ob.rotation_euler = loc, UP
    return link(ob, parent)


def arc(m, r):
    """A rod bent into an arc, drawn on by its bevel factors."""
    cu = bpy.data.curves.new("arc", "CURVE")
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps = "3D", r, 6, True
    cu.bevel_factor_mapping_start = cu.bevel_factor_mapping_end = "SPLINE"
    s = cu.splines.new("POLY")
    s.points.add(48)
    cu.materials.append(m)
    ob = link(bpy.data.objects.new("arc", cu))

    def lay(a, b, rise, u0, u1):
        ob.hide_render = u1 - u0 < .01
        for q, p in enumerate(s.points):
            k = q / 48
            v = mix(a, b, k)
            v.z += rise * math.sin(k * TAU / 2) ** .75
            p.co = (*v, 1)
        cu.bevel_factor_start, cu.bevel_factor_end = u0, u1
    return lay


# ---------------------------------------------------------------- the room


def lamp(loc, at, size, watt, color, shape="DISK"):
    L = bpy.data.lights.new("a", "AREA")
    L.shape, L.size, L.energy, L.color = shape, size, watt, color
    o = link(bpy.data.objects.new("a", L))
    o.location = loc
    o.rotation_euler = (Vector(at) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return o


def room():
    sc = bpy.context.scene
    mesh([(-40, -20, 0), (40, -20, 0), (40, 18, 0), (-40, 18, 0)], [(0, 1, 2, 3)], thick=0, mat=wood())
    w = bpy.data.worlds.new("w")
    w.use_nodes = True
    n, l = w.node_tree.nodes, w.node_tree.links
    # the camera sees flat midnight; surfaces see a little more of it, so glass and glaze have something to show
    bg = n["Background"]
    bg.inputs[0].default_value, bg.inputs[1].default_value = lin(ROOM), 1.0
    bg2 = n.new("ShaderNodeBackground")
    bg2.inputs[0].default_value, bg2.inputs[1].default_value = lin("#3a466e"), .55
    lp, mx = n.new("ShaderNodeLightPath"), n.new("ShaderNodeMixShader")
    l.new(lp.outputs["Is Camera Ray"], mx.inputs["Fac"])
    l.new(bg2.outputs[0], mx.inputs[1])
    l.new(bg.outputs[0], mx.inputs[2])
    l.new(mx.outputs[0], n["World Output"].inputs["Surface"])
    sc.world = w
    lamp((-7, -5.5, 7.5), (-1, 0, .4), 2.6, 1050, (1, .80, .58))        # the warm lamp, upper left
    for o in (lamp((9, -6, 6), (3, 0, .5), 6, 230, (.80, .86, 1)),      # a quiet cool fill
              lamp((5, 7, 5), (0, 0, .6), 3, 420, (.66, .76, 1)),       # rim from behind
              lamp((4.5, -5, 7), (4.5, 1, .6), 3, 260, (1, .86, .68))):  # so the scores get light too
        o.visible_glossy = False                                       # no glare off the table
    # behind, out of focus: more of the same apparatus, and two small lamps
    frost = mat("frost-far", "#aab6cc", .42, Transmission_Weight=.7, IOR=1.45)
    copper = mat("copper-far", "#c07a50", .28, 1.0)
    warm = glow("warm-far", "#ff9a4a", 5)
    random.seed(5)
    for x, y, z, r in ((-11, 9, 2.6, .45), (-8, 13, 1.5, .5), (-5.5, 10.5, 3.6, .38), (-1.5, 14, 2.4, .5), (3, 12, 4.0, .42), (7.5, 10, 2.2, .46), (11, 13, 3.4, .55), (14, 9, 1.6, .4), (6, 15, 1.4, .4)):
        ball(frost, r, (x, y, z))
        span(rod(copper, .045), (x, y, 0), (x, y, z - r * .8))
    for x, y, z in ((-9.5, 11, 1.2), (9.5, 14, 2.6), (1.0, 16, .9), (15, 12, .8)):
        ball(warm, .17, (x, y, z))


# ---------------------------------------------------------------- the film


def film():
    _meshes.clear()
    room()
    sc = bpy.context.scene
    c = bpy.data.cameras.new("cam")
    c.sensor_fit = "HORIZONTAL"
    c.lens = 65 if TALL else 35
    c.dof.use_dof = True
    cam = link(bpy.data.objects.new("cam", c))
    sc.camera = cam
    random.seed(11)

    ink = mat("ink", "#10131a", .75, Specular_IOR_Level=.1)
    ivory = live("ivory", "#e4ddd0", .24, Specular_IOR_Level=.5)
    stone = mat("stone", "#c3c2c4", .3, Coat_Weight=.3, Coat_Roughness=.2)
    slate = mat("slate", "#5b6685", .32, Coat_Weight=.3)
    copper = mat("copper", "#d08a5e", .24, 1.0)
    frost = mat("frost", "#c4d0e6", .36, Transmission_Weight=.82, IOR=1.45)
    frost_live = live("frost-live", "#aebbd4", .36, Transmission_Weight=.7, IOR=1.45)
    hotm = glow("hot", "#ff7a2a", 2.2)
    pale = glow("pale", "#f3ece0", .85)

    def tile(word, w, size=.52, h=H, d=D):
        e = empty()
        b = box(w, d, h, ivory, parent=e, bevel=.075)
        b.color = (0, 0, 0, 1)
        text(word, size, ink, (0, -d / 2 - .006, h / 2 + .01), e)
        return e, b

    T = [tile(w, k) for w, k in WORDS]
    total = sum(k for _, k in WORDS)

    def row(gap):
        x = -(total + gap * 4) / 2 - 1.1
        out = []
        for _, k in WORDS:
            out.append(x + k / 2)
            x += k + gap
        return out, x

    r0, _ = row(.012)
    r1, end = row(.2)

    # numbers: a little row of copper pins on each token, each with a bead
    bars = []
    for i, ((e, b), (w, k)) in enumerate(zip(T, WORDS)):
        n = max(5, int(k / .2))
        out = []
        for j in range(n):
            x = (j + .5) * (k - .1) / n - (k - .1) / 2
            p, bead = rod(copper, .033, e), ball(copper, .052, parent=e)
            p.location = (x, 0, H - .02)
            h1, h2 = random.uniform(.14, .62), random.uniform(.14, .7)
            hp = hb = None
            if i == 4:
                hp, hb = rod(hotm, .037, e), ball(hotm, .058, parent=e)
                hp.location = (x, 0, H - .02)
            out.append((p, bead, hp, hb, x, h1, h2))
        bars.append(out)

    # a sketch of the space the numbers describe: related words on rods round each token
    M = [Vector(p) for p in ((-3.9, 1.6, 1.15), (-1.75, 3.1, 1.75), (.1, -.35, .55), (2.75, .9, 1.35), (3.0, 3.6, 2.35))]
    near = [(("sky", -1.3, .5, .35), ("moon", -.75, -1.0, -.4), ("day", 1.1, .3, .75)), (("petals", -1.55, .2, .7), ("garden", 1.7, .2, .75), ("leaves", 1.4, -.7, -.35)),
            (("build", -1.4, -.1, .2), ("create", 1.5, -.25, .5), ("grow", -.95, -1.0, -.1)), (("meal", 1.3, -.1, .5), ("lunch", 1.05, -1.0, -.35), ("bread", -1.25, -.35, .0)), (("with", -1.15, .4, .45), ("into", 1.2, .3, .25), ("of", 1.0, -.6, -.5))]
    tags = []
    for i, (m, group) in enumerate(zip(M, near)):
        for w, dx, dy, dz in group:
            e = empty(m + Vector((dx, dy, dz)))
            k = .17 * len(w) + .3
            box(k, .13, .46, stone, parent=e, bevel=.05)
            text(w, .3, ink, (0, -.071, .235), e)
            tags.append((e, rod(copper, .016), ball(frost, .11), i, random.random()))
    posts = [(rod(copper, .034), ball(copper, .085)) for _ in T]

    # context: rods arc from earlier tokens to later ones; into the newest one they glow
    arcs = []
    for j in range(1, 5):
        for i in range(j):
            into = j == 4
            if into:
                arcs.append((arc(glow(f"hot{i}", "#ff7426", 1.0 + i * .5), .018 + i * .009), i, j, True))
            else:
                arcs.append((arc(copper, .012), i, j, False))
    spill = bpy.data.lights.new("spill", "AREA")
    spill.shape, spill.size, spill.color = "DISK", 1.0, (1, .42, .1)
    spill_o = link(bpy.data.objects.new("spill", spill))

    # the scores: a few likely tokens on glass pillars, and the rest of the vocabulary behind
    cx = [end + 1.1 + i * 2.12 for i in range(4)]
    cols = []
    for (w, p, pc), x in zip(NEXT, cx):
        col = box(1.05, .6, 3.4, frost_live if w == "sunlight" else frost, (x, 2.1, -3.42), bevel=.1)
        col.color = (1 if w == "sunlight" else 0, 0, 0, 1)
        lab = empty((x, 1.8, 0))
        text(f"{pc}%", .46, pale, (0, 0, 0), lab, SANS)
        cap = tile(w, .24 * len(w) + .34, .46, .74, .28)
        cols.append((col, lab, cap, .3 + p * 3.3, x))
    crowd = []
    for i in range(130):
        x, y = random.uniform(-7.5, 12), random.uniform(3.6, 8.6)
        o = rod(frost if i % 4 else slate, .1)
        o.location = (x, y, 0)
        crowd.append((o, ball(frost if i % 4 else slate, .1), random.uniform(.08, .42), random.random()))
    nx = end + 1.34
    mid = (cx[0] + cx[3]) / 2

    # (t, where the camera is, what it looks at, f-stop)
    if TALL:
        K = [(0, (-9.0, -10.5, 3.2), (-1.55, 0, .25), .34),
             (.15, (-1.1, -15.8, 4.6), (-1.1, 0, .45), .4), (.18, (-1.1, -15.8, 4.6), (-1.1, 0, .45), .4),
             (.25, (-1.1, -15.4, 5.0), (-1.1, 0, .6), .4),
             (.34, (-1.9, -16.5, 11.5), (-.3, 1.2, .9), .55), (.425, (.9, -16.3, 11.8), (-.3, 1.2, .9), .55),
             (.51, (-2.6, -14.6, 3.4), (-1.1, 0, 1.0), .34), (.62, (-.9, -15.2, 4.4), (-1.1, 0, 1.0), .4),
             (.72, (mid - 1.1, -15.4, 5.8), (mid - .05, 1, 1.0), .42), (.825, (mid - .1, -15.2, 5.8), (mid + .05, 1, 1.0), .42),
             (.93, (1.6, -20.0, 5.4), (.25, 0, .35), .42), (1, (.5, -19.8, 5.2), (.25, 0, .35), .42)]
    else:
        K = [(0, (-6.6, -5.0, 1.55), (-2.4, 0, .35), .18),
             (.07, (-4.6, -6.4, 1.9), (-2.0, 0, .35), .2),
             (.15, (-1.5, -9.0, 2.9), (-1.1, 0, .2), .3), (.18, (-1.35, -9.0, 2.9), (-1.1, 0, .2), .3),
             (.25, (-1.1, -9.0, 3.1), (-1.1, 0, .45), .3),
             (.34, (-2.2, -10.9, 8.7), (-.45, 1.0, 1.35), .4), (.425, (1.0, -10.7, 9.0), (-.2, 1.0, 1.35), .4),
             (.51, (-3.6, -7.6, 2.0), (-1.2, 0, .8), .24), (.62, (-1.7, -8.9, 2.7), (-1.1, 0, .75), .3),
             (.72, (3.6, -12.0, 4.9), (5.9, .9, .7), .26), (.825, (5.3, -11.9, 4.8), (6.15, .9, .7), .26),
             (.93, (1.8, -12.2, 2.75), (.45, 0, .2), .3), (1, (.8, -11.9, 2.65), (.4, 0, .2), .3)]

    def camera(t):
        i = max(0, min(len(K) - 2, sum(t >= k[0] for k in K) - 1))
        a, b = K[i], K[i + 1]
        k = move(t, a[0], b[0])
        # a smoother hand: part eased, part even, so it never quite stops between the beats
        k = .82 * k + .18 * seg(t, a[0], b[0])
        p, q = mix(a[1], b[1], k), mix(a[2], b[2], k)
        aim(cam, p, q)
        c.dof.focus_distance = (p - q).length
        c.dof.aperture_fstop = mix(a[3], b[3], k)

    def up(t):
        camera(t)
        cut = move(t, .05, .13)
        for i, (e, b) in enumerate(T):
            u = move(t, .045 + i * .012, .115 + i * .012)
            p = Vector((mix(r0[i], r1[i], u), 0, .34 * math.sin(u * TAU / 2)))
            s = .02 * i
            m = move(t, .27 + s * .4, .335 + s * .4) - move(t, .43 + s * .3, .49 + s * .3)
            q = hop(p, M[i], m, .5)
            e.location = q
            e.rotation_euler = (0, 0, (.05, -.06, .04, -.05, .06)[i] * math.sin(u * TAU / 2) * 2)
            post, foot = posts[i]
            span(post, (q.x, q.y, 0), (q.x, q.y, q.z + .03), 1 if m > .05 else 0)
            foot.location = (q.x, q.y, .05)
            foot.hide_render = post.hide_render
            # the pins rise, stay through the map and the context step, then drop away before the scores
            for bi, (pin, bead, hp, hb, x, h1, h2) in enumerate(bars[i]):
                g = back(seg(t, .19 + i * .008 + bi * .003, .24 + i * .008 + bi * .003))
                h = mix(h1, h2, move(t, .54 + i * .012, .6 + i * .012)) if i else h1
                h *= max(0, g) * (1 - move(t, .66, .7))
                pin.scale = (1, 1, max(.001, h))
                bead.location = (x, 0, H + h)
                pin.hide_render = bead.hide_render = h < .02
                if hp:
                    k = move(t, .55, .62)
                    hp.scale = (1, 1, max(.001, h * k * 1.005))
                    hb.location = (x, 0, H + h)
                    hp.hide_render = h * k < .02
                    hb.hide_render = hp.hide_render or k < .97
                    if k >= .97:
                        bead.hide_render = True
                    if k > .02:
                        pin.hide_render = k > .97
        hot = move(t, .575, .635) * (1 - move(t, .655, .69))
        T[4][1].color = (hot, 0, 0, 1)

        for e, stem, joint, i, r in tags:
            k = back(seg(t, .322 + r * .03, .362 + r * .03)) * (1 - move(t, .425, .45))
            e.scale = (max(.001, k),) * 3
            for ch in e.children:
                ch.hide_render = k < .01
            a = T[i][0].location + Vector((0, 0, H / 2))
            b = e.location + Vector((0, .02, .03))
            span(stem, a, b, clamp(k))
            joint.location = b + Vector((0, 0, -.1))
            joint.hide_render = k < .5

        for lay, i, j, into in arcs:
            a = .5 + (.025 if into else 0) + i * .006 + (j - 1) * .004
            g0, g1 = move(t, .645, .69), move(t, a, a + .055)
            pa = T[i][0].location + Vector((.1, -.1 if into else .09, H - .02))
            pb = T[j][0].location + Vector((-.45 + i * .26 if into else -.2, -.1 if into else .09, H - .02))
            rise = .65 + .3 * (j - i) if into else .45 + .12 * (j - i)
            lay(pa, pb, rise, min(g0, g1), g1)

        # light from whatever is live spills on the table
        pk = move(t, .83, .905)

        for o, tip, h, r in crowd:
            k = move(t, .675 + r * .03, .73 + r * .03) - move(t, .86 + r * .03, .9 + r * .03) + move(t, .95 + r * .02, .985 + r * .01) * .9
            o.scale = (1, 1, max(.001, h * k))
            tip.location = (o.location.x, o.location.y, h * k)
            o.hide_render = tip.hide_render = k < .03

        spill_at, spill_w = T[4][0].location + Vector((0, .55, .55)), 26 * hot
        for i, (col, lab, (ce, cb), h, x) in enumerate(cols):
            g = max(0, back(seg(t, .685 + i * .012, .755 + i * .012), 1.1)) * (1 - move(t, .87, .92))
            top = h * g
            col.location.z = -3.42 + top
            col.hide_render = g < .02
            k = seg(t, .69 + i * .012, .74 + i * .012) * (1 - move(t, .84, .87))
            lab.location.z = top + .42
            lab.scale = (max(.001, ease(clamp(k))),) * 3
            for ch in lab.children:
                ch.hide_render = k < .01
            home = Vector((x, .25, 0))
            if i == 0:
                won = move(t, .775, .815)
                cb.color = (won, 0, 0, 1)
                ce.location = hop(home, Vector((nx, 0, 0)), pk, .9) if pk > 0 else home
                s = ease(clamp(seg(t, .69, .74)))
                z = s * mix(1, H / .74, pk)   # it lands the same height as the rest of the row
                ce.scale = (max(.001, z),) * 3
                if won > 0:
                    spill_at, spill_w = ce.location + Vector((0, .5, .5)), 30 * won
            else:
                s = ease(clamp(seg(t, .69 + i * .012, .74 + i * .012))) * (1 - move(t, .86, .9))
                ce.location = home
                ce.scale = (max(.001, s),) * 3
            for ch in ce.children:
                ch.hide_render = s < .01
        spill_o.location = spill_at
        spill_o.rotation_euler = (math.radians(35), 0, 0)
        spill.energy = spill_w
        spill_o.hide_render = spill_w < .5

    def tune(sc):
        sc.cycles.max_bounces = 7
        sc.cycles.transmission_bounces = 7
        sc.cycles.glossy_bounces = 3
        sc.cycles.adaptive_threshold = 0.015
        sc.cycles.sample_clamp_indirect = 4
        sc.cycles.filter_width = 1.4

    up.tune = tune
    return up
