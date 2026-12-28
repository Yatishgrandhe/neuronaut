"""The paper hero loop. The scroll film is in film.py."""
import math, os, random
from mathutils import Vector
import bpy
from paper import *

UP = (TAU / 4, 0, 0)
TALL = os.environ.get("TALL") == "1"


def strip3(a, b, w=.05, hue="mist", sag=0.0, n=14):
    """A thin paper strip between two points, standing on edge a little."""
    vs = []
    for i in range(n + 1):
        k = i / n
        p = mix(a, b, k)
        p.z -= sag * 4 * k * (1 - k)
        vs += [(p.x, p.y, p.z - w / 2), (p.x, p.y, p.z + w / 2)]
    return mesh(vs, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)], hue, .012)


SHAPES = 4   # maple, pine, round, star: one stretch of the clip each (home-v6/hero-stage.tsx knows the times)
ANSWER = (2, 1, 0, 2)   # the network was only shown three kinds, so a star comes out as a maple leaf


def star(n=5, r=.62, q=.27):
    out = []
    for i in range(2 * n):
        a = TAU / 4 + i * TAU / (2 * n)
        k = r if i % 2 == 0 else q
        out.append((k * math.cos(a), k * math.sin(a)))
    return out


def streak(n=12):
    """An orange strip that can be laid along any part of a link, frame by frame."""
    ob = mesh([(0, 0, -9)] * (2 * (n + 1)), [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)], "orange", .02)
    def lay(a, b, u0, u1, w, sag=.05):
        ob.hide_render = u1 - u0 < .01
        if ob.hide_render:
            return
        co = []
        for i in range(n + 1):
            k = u0 + (u1 - u0) * i / n
            p = mix(a, b, k)
            p.z -= sag * 4 * k * (1 - k)
            co += [p.x, p.y - .015, p.z - w / 2, p.x, p.y - .015, p.z + w / 2]
        ob.data.vertices.foreach_set("co", co)
        ob.data.update()
    return lay


def hero():
    """A small image model made of card. A shape goes in, signals run through, one of three answers lights up."""
    from scenes import leaf
    if TALL:
        home, look, lens, focus = Vector((-.62, -13.2, 4.7)), Vector((-.4, 0, 1.75)), 51, 13.3
        xs = (-1.55, -.05, 1.45, 2.85)
        sx, sy, sk = -3.05, -.7, .8
    else:
        home, look, lens, focus = Vector((-3.4, -11.2, 3.9)), Vector((-1.75, 0, 1.95)), 29, 11.4
        xs = (-.95, .95, 2.8, 4.45)
        sx, sy, sk = -2.95, -.75, 1
    cam = stage(cam=home, look=look, lens=lens, dof=focus, fstop=1.3, key=1.25)
    rim = bpy.data.lights.new("rim", "AREA")   # picks the paper edges out of the dark
    rim.shape, rim.size, rim.energy, rim.color = "DISK", 2.4, 520, (.8, .87, 1)
    ro = link(bpy.data.objects.new("rim", rim))
    ro.location = (6.5, 5.5, 6.5)
    ro.rotation_euler = (Vector((1.5, 0, 1.8)) - ro.location).to_track_quat("-Z", "Y").to_euler()
    random.seed(3)
    kinds = [leaf(0), leaf(1), leaf(2)]
    sizes = (4, 5, 4, 3)
    pos, nodes = [], []
    for c, (x, n) in enumerate(zip(xs, sizes)):
        col, nn = [], []
        for i in range(n):
            f = i - (n - 1) / 2
            p = Vector((x, f * 1.0 + .5, 1.95 + f * .62 + (.14 if i % 2 else -.06)) if c < 3 else (x, .45 + f * .85, 1.95 + f * 1.16))
            col.append(p)
            if c < 3:
                block(.05, .05, p.z, "mist", (p.x, p.y + .08, 0), bevel=0)
                e = empty(p)
                nn.append((e, sheet(ring(.4, 60), .15, parent=e, rot=UP, bevel=.025, mat=paper_live())))
        pos.append(col)
        nodes.append(nn)
    ends = lambda c, i, j: (pos[c][i] + Vector((.33, .04, 0)), pos[c + 1][j] + Vector((-.33 if c < 2 else -.46, .04, 0)))
    for c in range(3):
        for i in range(sizes[c]):
            for j in range(sizes[c + 1]):
                strip3(*ends(c, i, j), .02, "grey", .05)
    # what goes in: a card that turns to show the next shape
    src = empty((sx, sy, 1.62 * sk + .1))
    src.scale = (sk,) * 3
    sheet(rrect(1.9, 2.3, .12), .07, "white", parent=src, rot=UP, bevel=.012)
    ins = []
    for k, (o, s) in enumerate(((kinds[2], 1.22), (kinds[1], 1.22), (kinds[0], 1.3), (star(), 1.22))):
        g = sheet(o, .07, "orange", parent=src, rot=UP, loc=(0, -.07, .02), bevel=.012)
        g.scale = (s,) * 3
        ins.append(g)
    block(.07, .07, .9 * sk, "mist", (sx, sy + .06, 0), bevel=0)
    # three answers
    outs = []
    for i, p in enumerate(pos[3]):
        block(.05, .05, p.z, "mist", (p.x, p.y + .08, 0), bevel=0)
        e = empty(p)
        cd = sheet(rrect(1.12, 1.08, .1), .08, parent=e, rot=UP, mat=paper_live(), bevel=.014)
        g = sheet(kinds[i], .045, "ink", parent=e, rot=UP, loc=(0, -.055, 0), bevel=.006)
        g.scale = (.6,) * 3
        outs.append((e, cd))
    # the examples it learned from, left lying on the table
    # (on the wide picture the left third stays bare: the words stand there)
    spots = [(-1.5, -3.0), (.4, -2.3), (2.2, -3.2), (3.9, -2.2), (5.7, -1.2), (-2.6, 3.4), (6.4, 1.9), (1.1, -4.3), (4.4, -4.0)]
    if TALL:
        spots = [(-3.9, -2.4), (-2.2, -3.4), (-.5, -2.3), (1.1, -3.4), (2.6, -2.2), (3.6, -3.6), (-4.4, 1.6), (4.6, .8), (-.2, -4.6)]
    for k, (x, y) in enumerate(spots):
        e = empty((x, y, .03 + .004 * k))
        e.rotation_euler.z = random.uniform(-.9, .9)
        sheet(rrect(.92, 1.08, .07), .035, ("mist", "grey", "mist")[k % 3], parent=e, bevel=.006)
        g = sheet(kinds[k % 3], .03, "white" if k % 3 == 1 else "grey", parent=e, loc=(0, 0, .03), bevel=.005)
        g.scale = (.52,) * 3
    # which nodes answer to which shape
    live = (((0, 1, 3), (1, 2, 4), (1, 3)), ((1, 2, 3), (0, 2, 3), (1, 2)), ((0, 2), (0, 1, 3), (0, 2)), ((0, 1, 2, 3), (1, 2, 4), (0, 1, 3)))
    face = math.atan2(home.x - sx, sy - home.y)
    pool = [streak() for _ in range(24)]
    leg = [(.12, .25), (.25, .38), (.38, .51), (.51, .64)]

    def up(t):
        q = min(int(t * SHAPES), SHAPES - 1)
        t = t * SHAPES - q
        ans = ANSWER[q]
        for k, g in enumerate(ins):
            g.hide_render = k != q
        a = -TAU / 4 * (1 - move(t, 0, .1)) + TAU / 4 * move(t, .92, 1)
        src.rotation_euler.z = face + (.2 - face) * (1 - abs(a) / (TAU / 4)) + a   # edge-on to the camera when the shape is swapped
        hop_ = math.sin(clamp(seg(t, .1, .18)) * TAU / 2) * .05
        src.scale = (sk * (1 + hop_),) * 3
        # signals: from the card, layer to layer, to one answer
        runs = [((Vector((sx + .8 * sk, sy, 1.7 * sk + .1)), pos[0][i] + Vector((-.33, .04, 0))), 0) for i in live[q][0]]
        for c in (0, 1):
            runs += [(ends(c, i, j), c + 1) for i in live[q][c] for j in live[q][c + 1]]
        runs += [(ends(2, i, ans), 3) for i in live[q][2]]
        for r, lay in enumerate(pool):
            if r >= len(runs):
                lay(pos[0][0], pos[0][0], 0, 0, 0)
                continue
            (p0, p1), l = runs[r]
            u1 = move(t, leg[l][0], leg[l][1])
            u0 = move(t, .84, .92)            # the path stays lit until the answer has been read
            lay(p0, p1, u0, u1, .055)
        for c, nn in enumerate(nodes):
            for i, (e, d) in enumerate(nn):
                k = back(seg(t, leg[c][1] - .02, leg[c][1] + .05)) * (1 - move(t, .86, .94)) if i in live[q][c] else 0
                tint(d, k)
                e.scale = (1 + .14 * k,) * 3
        k = back(seg(t, .64, .72)) * (1 - move(t, .9, .98))
        for i, (e, cd) in enumerate(outs):
            on = k if i == ans else 0
            tint(cd, on)
            e.scale = (1 + .26 * on - (.06 * k if i != ans else 0),) * 3
        # the camera leans a little to one side and back, so the depth shows
        s = math.sin(t * TAU)
        aim(cam, home + Vector((.55 * s, 0, .1 * s)), look)
    return up
