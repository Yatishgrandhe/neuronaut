"""The studio the lesson pictures are built in: the same dark oiled table, midnight room, warm lamp, glazed
ceramic, frosted glass and copper as the film (film.py), plus the shapes the fifteen models are made of."""
import math, random
import bpy
from mathutils import Vector
from mathutils import noise as mnoise
from paper import TAU, lin, link, mesh, empty, move, seg, clamp, ease, back, mix, hop, aim, ring, rrect
import film
from film import mat, box, rod, ball, span, lamp

FRONT = (TAU / 4, 0, 0)   # stand a flat outline up, facing the camera
ROOM = "#2b3044"          # the far room: the site's midnight after the view transform
M = {}                    # materials of the scene being built
LIT = {"k": 1.0}

# ---------------------------------------------------------------- materials


def _n(m, kind, **inputs):
    node = m.node_tree.nodes.new(kind)
    for k, v in inputs.items():
        node.inputs[k.replace("_", " ")].default_value = v
    return node


def _ramp(m, fac, stops):
    r = m.node_tree.nodes.new("ShaderNodeValToRGB")
    els = r.color_ramp.elements
    while len(els) < len(stops):
        els.new(.5)
    for e, (pos, col) in zip(els, stops):
        e.position, e.color = pos, lin(col)
    m.node_tree.links.new(fac, r.inputs["Fac"])
    return r.outputs["Color"]


def _noise(m, scale, stretch=(1, 1, 1), detail=5, rough=.6):
    """Noise in the object's own space, so grain stays put while the object moves."""
    nt = m.node_tree
    co, mp = nt.nodes.new("ShaderNodeTexCoord"), nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = stretch
    nt.links.new(co.outputs["Object"], mp.inputs["Vector"])
    t = _n(m, "ShaderNodeTexNoise", Scale=scale, Detail=detail, Roughness=rough)
    nt.links.new(mp.outputs["Vector"], t.inputs["Vector"])
    return t.outputs["Fac"]


def surface(name, colors, rough, metal=0.0, tone=(2.0, (1, 1, 1)), gloss=(6.0, .05), bump=(40.0, .05), **more):
    """A material with a little life in it: two or three tones, uneven sheen and a fine grain."""
    m = mat(name, colors[0], rough, metal, **more)
    l, p = m.node_tree.links, m.node_tree.nodes["Principled BSDF"]
    if len(colors) > 1:
        stops = [(.38 + .24 * i / (len(colors) - 1), c) for i, c in enumerate(colors)]
        l.new(_ramp(m, _noise(m, tone[0], tone[1]), stops), p.inputs["Base Color"])
    if gloss:
        r = _n(m, "ShaderNodeMapRange", From_Min=.35, From_Max=.65, To_Min=max(0, rough - gloss[1]), To_Max=rough + gloss[1])
        l.new(_noise(m, gloss[0], detail=3), r.inputs["Value"])
        l.new(r.outputs["Result"], p.inputs["Roughness"])
    if bump:
        b = _n(m, "ShaderNodeBump", Strength=bump[1], Distance=.02)
        l.new(_noise(m, bump[0], detail=6), b.inputs["Height"])
        l.new(b.outputs["Normal"], p.inputs["Normal"])
    return m


def hot(name="hot", flat=(1, 0, 1), k=1.0, cold="#e8d6c4", colors=("#ffc873", "#ff7a1c", "#c43f05"), rough=.34):
    """Lit from inside: a pale heart, deep orange edges. ob.color = (v, 0, 0, 1) dims it, v in 0..1."""
    m = mat(name, cold, rough, Specular_IOR_Level=.3, Coat_Weight=.15, Coat_Roughness=.18)
    nt, l = m.node_tree, m.node_tree.links
    p = nt.nodes["Principled BSDF"]
    co = nt.nodes.new("ShaderNodeTexCoord")
    fl = _n(m, "ShaderNodeVectorMath")
    fl.operation = "MULTIPLY"
    fl.inputs[1].default_value = flat
    l.new(co.outputs["Generated"], fl.inputs[0])
    dist = nt.nodes.new("ShaderNodeVectorMath")
    dist.operation = "DISTANCE"
    l.new(fl.outputs[0], dist.inputs[0])
    dist.inputs[1].default_value = tuple(.5 * f for f in flat)
    lw = _n(m, "ShaderNodeLayerWeight", Blend=.45)
    add = nt.nodes.new("ShaderNodeMath")
    add.operation = "MULTIPLY_ADD"
    add.inputs[1].default_value = .42
    l.new(lw.outputs["Facing"], add.inputs[0])
    l.new(dist.outputs["Value"], add.inputs[2])
    grain = nt.nodes.new("ShaderNodeMath")
    grain.operation = "MULTIPLY_ADD"
    grain.inputs[1].default_value = .35
    l.new(_noise(m, 3.5, detail=4), grain.inputs[0])
    l.new(add.outputs[0], grain.inputs[2])
    l.new(_ramp(m, grain.outputs[0], [(.2, colors[0]), (.5, colors[1]), (.86, colors[2])]), p.inputs["Emission Color"])
    info, sep = nt.nodes.new("ShaderNodeObjectInfo"), nt.nodes.new("ShaderNodeSeparateColor")
    l.new(info.outputs["Color"], sep.inputs[0])
    s = nt.nodes.new("ShaderNodeMath")
    s.operation = "MULTIPLY"
    s.inputs[1].default_value = k
    l.new(sep.outputs["Red"], s.inputs[0])
    l.new(s.outputs[0], p.inputs["Emission Strength"])
    base = nt.nodes.new("ShaderNodeMix")
    base.data_type = "RGBA"
    base.inputs["A"].default_value = lin(cold)
    base.inputs["B"].default_value = lin("#4a1803")
    l.new(sep.outputs["Red"], base.inputs["Factor"])
    l.new(base.outputs["Result"], p.inputs["Base Color"])
    b = _n(m, "ShaderNodeBump", Strength=.1, Distance=.02)
    l.new(_noise(m, 45, detail=4), b.inputs["Height"])
    l.new(b.outputs["Normal"], p.inputs["Normal"])
    return m


def walnut(name, stretch=(.5, 7, 7), tones=("#2a170e", "#4b2b19", "#6d4429"), rough=.3):
    m = surface(name, tones, rough, tone=(1.6, stretch), gloss=(2.0, .08), bump=None, Coat_Weight=.25, Coat_Roughness=.2)
    b = _n(m, "ShaderNodeBump", Strength=.18, Distance=.02)
    m.node_tree.links.new(_noise(m, 5, stretch, 8), b.inputs["Height"])
    m.node_tree.links.new(b.outputs["Normal"], m.node_tree.nodes["Principled BSDF"].inputs["Normal"])
    return m


def materials():
    M.clear()
    M["ivory"] = surface("ivory", ("#e1d9c8", "#e9e2d3", "#ece6da"), .24, tone=(1.3, (1, 1, 1)), gloss=(3, .07), bump=(70, .06), Coat_Weight=.45, Coat_Roughness=.12)
    M["stone"] = surface("stone", ("#a3a2a8", "#b0aeb2", "#bbb8b6"), .42, tone=(16, (1, 1, 1)), bump=(55, .22), Coat_Weight=.15)
    M["slate"] = surface("slate", ("#37425f", "#3f4b6a", "#455173"), .34, tone=(2.6, (1, 1, 1)), bump=(30, .14), Coat_Weight=.35, Coat_Roughness=.2)
    M["copper"] = surface("copper", ("#9c5a3a", "#cf8a5c", "#e0a078"), .24, 1.0, tone=(2.2, (1, 1, 1)), gloss=(4, .1), bump=(90, .03))
    M["brass"] = surface("brass", ("#b8741f", "#eaa944", "#f7c468"), .26, 1.0, tone=(2.4, (1, 1, 1)), gloss=(5, .1), bump=(80, .03))
    M["steel"] = surface("steel", ("#bcc4d2", "#d3d9e3"), .3, 1.0, tone=(1.0, (.4, 8, 8)), gloss=(12, .06), bump=(100, .02))
    M["frost"] = surface("frost", ("#c4d0e6",), .34, gloss=None, bump=(48, .1), Transmission_Weight=.82, IOR=1.45)
    M["glass"] = mat("glass", "#f2f6ff", .015, Transmission_Weight=1.0, IOR=1.22)
    M["ink"] = mat("ink", "#1b1f2a", .5, Specular_IOR_Level=.25)
    M["ash"] = mat("ash", "#6d7588", .5, Specular_IOR_Level=.3)
    M["walnut"] = walnut("walnut")
    M["paper"] = surface("paper", ("#ddd5c2", "#ece6d8"), .82, tone=(2.4, (1, 1, 1)), gloss=None, bump=(48, .32), Specular_IOR_Level=.2)
    M["leather"] = surface("leather", ("#8e3512", "#c4511c", "#d35e22"), .42, tone=(3, (1, 1, 1)), bump=(28, .5), Coat_Weight=.2)
    M["hot"] = hot("hot", k=.9)
    M["hot-flat"] = hot("hot-flat", (1, 1, 0), k=.82)
    M["ember"] = hot("ember", (1, 1, 0), k=1.0, colors=("#ff8a26", "#f25a08", "#a83802"))   # deeper: for flat things that must stay orange
    M["ember-up"] = hot("ember-up", (1, 0, 1), k=.92, colors=("#ffa23a", "#fa6208", "#ad3a02"))
    return M


# ---------------------------------------------------------------- shapes


def lit(o, v=1.0):
    o.color = (v, 0, 0, 1)
    return o


def slab(outline, thick, m, loc=(0, 0, 0), parent=None, rot=(0, 0, 0), bevel=.02, holes=()):
    """An outline in its own XY plane, given thickness and a soft edge. Lies on the table unless turned."""
    cu = bpy.data.curves.new("slab", "CURVE")
    cu.dimensions, cu.fill_mode = "2D", "BOTH"
    cu.extrude = max(.001, thick / 2 - bevel)
    cu.bevel_depth, cu.bevel_resolution, cu.offset = bevel, 3, -bevel
    for pts in (outline, *holes):
        s = cu.splines.new("POLY")
        s.points.add(len(pts) - 1)
        for q, (x, y) in zip(s.points, pts):
            q.co = (x, y, 0, 1)
        s.use_cyclic_u, s.use_smooth = True, False
    cu.materials.append(m)
    ob = bpy.data.objects.new("slab", cu)
    ob.location, ob.rotation_euler = loc, rot
    return link(ob, parent)


def tube(points, r, m, parent=None, closed=False, loc=(0, 0, 0)):
    """A wire or rail through the points. Returns (object, set(points))."""
    cu = bpy.data.curves.new("tube", "CURVE")
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps = "3D", r, 6, True
    s = cu.splines.new("POLY")
    s.points.add(len(points) - 1)
    s.use_cyclic_u = closed
    cu.materials.append(m)
    ob = bpy.data.objects.new("tube", cu)
    ob.location = loc
    link(ob, parent)

    def put(pts):
        for q, p in zip(s.points, pts):
            q.co = (p[0], p[1], p[2], 1)
    put(points)
    return ob, put


def hoop(r, thick, m, loc=(0, 0, 0), parent=None, rot=(0, 0, 0), n=96):
    ob = tube([(r * math.cos(i / n * TAU), r * math.sin(i / n * TAU), 0) for i in range(n)], thick, m, parent, True, loc)[0]
    ob.rotation_euler = rot
    return ob


def lathe(profile, m, loc=(0, 0, 0), parent=None, n=96, smooth=True, sharp=35):
    """Turn an (r, z) outline about the upright axis."""
    k = len(profile)
    vs = [(r * math.cos(i / n * TAU), r * math.sin(i / n * TAU), z) for i in range(n) for r, z in profile]
    fs = [(i * k + j, ((i + 1) % n) * k + j, ((i + 1) % n) * k + j + 1, i * k + j + 1) for i in range(n) for j in range(k - 1)]
    me = bpy.data.meshes.new("lathe")
    me.from_pydata(vs, [], fs)
    me.materials.append(m)
    if smooth:
        me.shade_smooth()
        me.set_sharp_from_angle(angle=math.radians(sharp))
    ob = bpy.data.objects.new("lathe", me)
    ob.location = loc
    return link(ob, parent)


def puck(r, h, m, loc=(0, 0, 0), parent=None, bevel=.04, r_in=0):
    """A disc (or a ring, with r_in) lying flat, edges rounded. loc is the centre of its base."""
    b = min(bevel, h / 2.2, (r - r_in) / 2.2)
    arc = lambda cr, cz, a0, a1: [(cr + b * math.cos(a0 + (a1 - a0) * i / 5), cz + b * math.sin(a0 + (a1 - a0) * i / 5)) for i in range(6)]
    pro = (arc(r - b, b, -TAU / 4, 0) + arc(r - b, h - b, 0, TAU / 4))
    if r_in:
        pro += arc(r_in + b, h - b, TAU / 4, TAU / 2) + arc(r_in + b, b, TAU / 2, TAU * .75)
        pro.append(pro[0])
    else:
        pro = [(.0001, 0)] + pro + [(.0001, h)]
    return lathe(pro, m, loc, parent)


def rivet(loc, parent=None, r=.035, m=None):
    return ball(m or M["copper"], r, loc, parent)


def glow_light(loc, watt, size=.8, parent=None, color=(1, .44, .12), down=None):
    """Orange spill from whatever is lit, onto the table and its neighbours."""
    L = bpy.data.lights.new("spill", "AREA")
    L.shape, L.size, L.energy, L.color = "DISK", size, watt, color
    o = link(bpy.data.objects.new("spill", L), parent)
    o.location = loc
    if down is not None:
        o.rotation_euler = down
    o.visible_camera = False
    return o


# ---------------------------------------------------------------- the room


def room(seed, depth=9.0, spread=13.0):
    """The table, the lamps and, far behind and out of focus, more of the same apparatus."""
    sc = bpy.context.scene
    film.ROOM = ROOM
    mesh([(-40, -20, 0), (40, -20, 0), (40, 18, 0), (-40, 18, 0)], [(0, 1, 2, 3)], thick=0, mat=film.wood())
    w = bpy.data.worlds.new("w")
    w.use_nodes = True
    n, l = w.node_tree.nodes, w.node_tree.links
    bg = n["Background"]
    bg.inputs[0].default_value, bg.inputs[1].default_value = lin(ROOM), 1.0
    bg2 = n.new("ShaderNodeBackground")
    bg2.inputs[0].default_value, bg2.inputs[1].default_value = lin("#46527a"), .6
    lp, mx = n.new("ShaderNodeLightPath"), n.new("ShaderNodeMixShader")
    l.new(lp.outputs["Is Camera Ray"], mx.inputs["Fac"])
    l.new(bg2.outputs[0], mx.inputs[1])
    l.new(bg.outputs[0], mx.inputs[2])
    l.new(mx.outputs[0], n["World Output"].inputs["Surface"])
    sc.world = w
    lamp((-6.5, -4.5, 7.0), (0, 0, .5), 2.4, 900, (1, .80, .58))           # the warm lamp, upper left
    for o in (lamp((8, -5, 5.5), (1, 0, .6), 6, 210, (.78, .85, 1)),        # a quiet cool fill
              lamp((4.5, 5.5, 4.5), (0, 0, .8), 2.6, 520, (.62, .74, 1)),   # rim from behind
              lamp((-5, 4.0, 3.0), (0, 0, .8), 2.0, 170, (1, .72, .46))):
        o.visible_glossy = False
    random.seed(seed)
    frost = mat("frost-far", "#aab6cc", .4, Transmission_Weight=.7, IOR=1.45)
    cop = mat("copper-far", "#c07a50", .28, 1.0)
    warm = film.glow("warm-far", "#ff8a34", 4.5)
    spots = []
    for i in range(11):
        x = -spread + (i + random.uniform(.15, .85)) * spread * 2 / 11
        y, z, r = depth + random.uniform(-1, 5), random.uniform(1.0, 4.6), random.uniform(.34, .56)
        ball(frost, r, (x, y, z))
        span(rod(cop, .04), (x, y, 0), (x, y, z - r * .8))
        spots.append(Vector((x, y, z)))
    for a, b in zip(spots, spots[1:]):
        if random.random() < .55:
            span(rod(cop, .03), a, b)
    for i in range(4):
        x = -spread * .8 + i * spread * .52 + random.uniform(-1.5, 1.5)
        ball(warm, random.uniform(.1, .17), (x, depth + random.uniform(2, 6), random.uniform(.6, 2.6)))


class Cam:
    """A camera on a slow, seamless drift: at t = 0 it is exactly where the still was taken."""

    def __init__(self, pos, look, lens=55, fstop=.5, focus=None, drift=(.34, .10)):
        c = bpy.data.cameras.new("cam")
        c.lens = lens
        c.dof.use_dof, c.dof.aperture_fstop = True, fstop
        self.o = link(bpy.data.objects.new("cam", c))
        bpy.context.scene.camera = self.o
        self.pos, self.look, self.drift = Vector(pos), Vector(look), drift
        self.focus = Vector(focus) if focus else self.look
        self(0)

    def __call__(self, t):
        view = (self.look - self.pos).normalized()
        side = view.cross(Vector((0, 0, 1))).normalized()
        a = t * TAU
        p = self.pos + side * (self.drift[0] * math.sin(a)) + Vector((0, 0, self.drift[1] * (1 - math.cos(a)))) - view * (.18 * (1 - math.cos(a)))
        aim(self.o, p, self.look)
        self.o.data.dof.focus_distance = (self.focus - p).dot((self.look - p).normalized())


def tune(sc):
    sc.cycles.max_bounces = 7
    sc.cycles.transmission_bounces = 7
    sc.cycles.glossy_bounces = 3
    sc.cycles.adaptive_threshold = .012
    sc.cycles.sample_clamp_indirect = 4
    sc.cycles.filter_width = 1.4


def scene(seed, **cam):
    """Start a picture: materials, room and camera. Returns the camera."""
    film._meshes.clear()
    materials()
    room(seed)
    return Cam(**cam)


def done(up):
    up.tune = tune
    return up
