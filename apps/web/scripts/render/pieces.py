"""The hero's loose pieces: glass, lit and copper balls, and the pale card, on a clear background.
One straight-on camera, one light from the upper left.

    blender -b -P pieces.py -- <outdir> [name ...]     then     node pieces.mjs <outdir>
"""
import math, os, sys
import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from paper import lin, link, setup, reset, rrect

# the card, in scene units (100 px = 1): the face, its corner, its edge, how far the side shows, the margin round it
CW, CH, CR, CB, CDROP, CM = 11.2, 3.6, .66, .11, .26, .4


def node(m, kind, **inputs):
    n = m.node_tree.nodes.new(kind)
    for k, v in inputs.items():
        n.inputs[k.replace("_", " ")].default_value = v
    return n


def material(name, color, rough, metal=0.0, **more):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = lin(color)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    for k, v in more.items():
        p.inputs[k.replace("_", " ")].default_value = v
    return m


def ramp(m, fac, stops):
    r = m.node_tree.nodes.new("ShaderNodeValToRGB")
    els = r.color_ramp.elements
    while len(els) < len(stops):
        els.new(.5)
    for e, (pos, col) in zip(els, stops):
        e.position, e.color = pos, lin(col) if isinstance(col, str) else col
    m.node_tree.links.new(fac, r.inputs["Fac"])
    return r.outputs["Color"]


def frosted(lit):
    """Frosted glass as it photographs: milky, a paler foot, and (lit) a warm heart."""
    m = material("lit" if lit else "frost", "#000000", .38, Specular_IOR_Level=.55, Coat_Weight=.25, Coat_Roughness=.2)
    nt, l = m.node_tree, m.node_tree.links
    p = nt.nodes["Principled BSDF"]
    geo, lw = nt.nodes.new("ShaderNodeNewGeometry"), node(m, "ShaderNodeLayerWeight", Blend=.5)
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    l.new(geo.outputs["Normal"], sep.inputs[0])
    up = node(m, "ShaderNodeMapRange", From_Min=-1, From_Max=1)
    l.new(sep.outputs["Z"], up.inputs["Value"])
    if lit:
        col = ramp(m, lw.outputs["Facing"], [(0, "#ffe3a8"), (.2, "#ffc275"), (.55, "#ff9046"), (1, "#d65c2a")])
        p.inputs["Emission Strength"].default_value = .93
        p.inputs["Base Color"].default_value = lin("#4a2a18")
    else:
        col = ramp(m, up.outputs["Result"], [(0, "#b4aea8"), (.14, "#939caa"), (.42, "#646f86"), (.75, "#66728a"), (1, "#8791a6")])
        edge = nt.nodes.new("ShaderNodeMix")
        edge.data_type = "RGBA"
        l.new(ramp(m, lw.outputs["Facing"], [(0, (0, 0, 0, 1)), (.45, (0, 0, 0, 1)), (.92, (1, 1, 1, 1))]), edge.inputs["Factor"])
        l.new(col, edge.inputs["A"])
        edge.inputs["B"].default_value = lin("#a6afbd")
        col = edge.outputs["Result"]
        p.inputs["Emission Strength"].default_value = .72
        p.inputs["Base Color"].default_value = lin("#2b3550")
    l.new(col, p.inputs["Emission Color"])
    # the fine grain of etched glass
    co = nt.nodes.new("ShaderNodeTexCoord")
    nz = node(m, "ShaderNodeTexNoise", Scale=60, Detail=4)
    l.new(co.outputs["Object"], nz.inputs["Vector"])
    bump = node(m, "ShaderNodeBump", Strength=.12, Distance=.02)
    l.new(nz.outputs["Fac"], bump.inputs["Height"])
    l.new(bump.outputs["Normal"], p.inputs["Normal"])
    return m


def sun(frm, strength, color, angle):
    L = bpy.data.lights.new("s", "SUN")
    L.energy, L.color, L.angle = strength, color, angle
    o = link(bpy.data.objects.new("s", L))
    o.rotation_euler = (-Vector(frm)).to_track_quat("-Z", "Y").to_euler()


def panel(loc, size, watt, color, tall=None):
    L = bpy.data.lights.new("a", "AREA")
    L.shape, L.size, L.energy, L.color = "DISK", size, watt, color
    if tall:   # a strip softbox: the long reflection that reads as polish
        L.shape, L.size_y = "RECTANGLE", tall
    o = link(bpy.data.objects.new("a", L))
    o.location = loc
    o.rotation_euler = (-Vector(loc)).to_track_quat("-Z", "Y").to_euler()


def stage(width, w, h, env, env_k):
    reset()
    sc = bpy.context.scene
    cam = bpy.data.cameras.new("c")
    cam.type, cam.ortho_scale = "ORTHO", width
    o = link(bpy.data.objects.new("c", cam))
    o.location, o.rotation_euler = (0, -20, 0), (math.pi / 2, 0, 0)
    sc.camera = o
    wd = bpy.data.worlds.new("w")
    wd.use_nodes = True
    bg = wd.node_tree.nodes["Background"]
    bg.inputs[0].default_value, bg.inputs[1].default_value = lin(env), env_k
    sc.world = wd
    setup(w, h, 192)
    sc.cycles.use_denoising = True
    sc.render.film_transparent = True
    sc.render.image_settings.color_mode = "RGBA"


def sphere(mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=160, ring_count=96, radius=2.3)
    ob = bpy.context.object
    bpy.ops.object.shade_smooth()
    ob.data.materials.append(mat)


def ball(kind):
    stage(5.12, 512, 512, "#2a3252", .7)
    if kind == "goal":
        m = material("copper", "#d98a5c", .18, 1.0)
        sphere(m)
        nt = bpy.context.scene.world.node_tree
        co = nt.nodes.new("ShaderNodeTexCoord")
        sep = nt.nodes.new("ShaderNodeSeparateXYZ")
        nt.links.new(co.outputs["Generated"], sep.inputs[0])
        r = nt.nodes.new("ShaderNodeMapRange")
        r.inputs["From Min"].default_value = -1
        nt.links.new(sep.outputs["Z"], r.inputs["Value"])
        els = nt.nodes.new("ShaderNodeValToRGB")
        cr = els.color_ramp.elements
        cr.new(.5), cr.new(.62)
        for e, (pos, c) in zip(cr, ((0, "#6a4636"), (.36, "#241a24"), (.6, "#7a6a68"), (1, "#c9bfb4"))):
            e.position, e.color = pos, lin(c)
        nt.links.new(r.outputs["Result"], els.inputs["Fac"])
        nt.links.new(els.outputs["Color"], nt.nodes["Background"].inputs[0])
        nt.nodes["Background"].inputs[1].default_value = 1.0
        sun((-1, -.9, 1.1), 1.2, (1, .86, .7), .2)
        panel((-4.5, -4.5, 3.5), 1.1, 200, (1, .9, .78), 4.5)
        panel((5.5, -1.5, 0), .5, 90, (.7, .78, 1), 6)
        panel((.5, -3, -5.5), 5, 90, (1, .7, .5), 1.2)
    else:
        sphere(frosted(kind == "lit"))
        sun((-1, -.9, 1.1), .5 if kind == "lit" else .9, (1, .9, .78), .4)
        panel((-3.2, -5, 3.6), 1.3, 90 if kind == "lit" else 130, (1, .93, .84))


def slab(lit):
    """The card: a rounded face with a fine bevel, and its thickness showing along the bottom."""
    stage(CW + 2 * CM, 1200, round(100 * (CH + CDROP + 2 * CM)), "#aeb2c0", .9)
    lift = CDROP / 2
    outline = lambda inset: rrect(CW - 2 * inset, CH - 2 * inset, CR - inset, 24)
    # rings from the front face back: (inset, depth, drop)
    rings = [(CB, 0, 0), (CB * .62, .012, 0), (CB * .29, .04, 0), (CB * .08, .075, 0), (0, CB, 0), (0, .55, CDROP), (CB, .66, CDROP)]
    verts, faces, n = [], [], len(outline(0))
    for inset, y, drop in rings:
        verts += [(x, y, z + lift - drop) for x, z in outline(inset)]
    faces.append(tuple(range(n)))
    for k in range(len(rings) - 1):
        for i in range(n):
            a, b = k * n + i, k * n + (i + 1) % n
            faces.append((a, a + n, b + n, b))
    me = bpy.data.meshes.new("card")
    me.from_pydata(verts, [], faces)
    face = material("face", "#fbf1e6" if lit else "#f4f1eb", .42, Specular_IOR_Level=.3)
    side = material("side", "#8f8f98", .4)
    edge = material("edge", "#f2a476" if lit else "#eeeae4", .25, Specular_IOR_Level=.6)
    if lit:
        for m, col, k in ((face, "#ff9a55", .12), (edge, "#ff6a24", 1.35), (side, "#c2410c", .7)):
            p = m.node_tree.nodes["Principled BSDF"]
            p.inputs["Emission Color"].default_value = lin(col)
            p.inputs["Emission Strength"].default_value = k
    for m in (face, edge, side):
        me.materials.append(m)
    for i, p in enumerate(me.polygons):
        k = 0 if i == 0 else (i - 1) // n
        p.material_index = 0 if i == 0 else (1 if k < 4 else 2)
        p.use_smooth = i > 0 and k < 4
    me.update()
    link(bpy.data.objects.new("card", me))
    sun((-.55, -1, .85), 2.7, (1, .93, .85), .3)
    sun((.9, -.4, -.3), .25, (.7, .78, 1), .6)


PIECES = {"ball": lambda: ball("glass"), "ball-lit": lambda: ball("lit"), "ball-goal": lambda: ball("goal"),
          "card": lambda: slab(False), "card-lit": lambda: slab(True)}

a = sys.argv[sys.argv.index("--") + 1:]
out = a[0]
os.makedirs(out, exist_ok=True)
for name in a[1:] or PIECES:
    PIECES[name]()
    bpy.context.scene.render.filepath = os.path.join(out, name + ".png")
    bpy.ops.render.render(write_still=True)
