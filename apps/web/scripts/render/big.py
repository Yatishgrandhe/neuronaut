"""The two home page pieces: the hero loop and the scroll film (one long take, t = 0..1, not a loop)."""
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


# ---------------------------------------------------------------- the film

WORDS = [("Sun", 1.02), ("flowers", 1.84), ("make", 1.36), ("food", 1.22), ("from", 1.28)]
NEXT = [("sunlight", .58, 58), ("light", .19, 19), ("water", .12, 12), ("soil", .02, 2)]


def tile(word, w, hue="white", size=.52, h=.86, d=.26, tc="ink"):
    e = empty()
    b = block(w, d, h, parent=e, bevel=.022, mat=paper_live() if hue == "live" else paper(hue))
    if hue == "live":
        tint(b, 0)
    text(word, size, tc, (0, -d / 2 - .006, h / 2 + .02), UP, e)
    return e, b


def film():
    stage(cam=(0, -11, 4), look=(0, 0, 1), lens=46, key=1.15)
    fill = bpy.data.lights.new("fill", "AREA")  # the scores stand to the right, away from the key
    fill.shape, fill.size, fill.energy, fill.color = "DISK", 3, 620, (1, 0.96, 0.9)
    fo = link(bpy.data.objects.new("fill", fill))
    fo.location = (2.5, -7.5, 8)
    fo.rotation_euler = (Vector((4.5, 1, .6)) - fo.location).to_track_quat("-Z", "Y").to_euler()
    cam = bpy.context.scene.camera
    random.seed(11)
    T = [tile(w, k, "live") for w, k in WORDS]
    total = sum(k for _, k in WORDS)
    def row(gap):
        x = -(total + gap * 4) / 2 - 1.1
        out = []
        for _, k in WORDS:
            out.append(x + k / 2)
            x += k + gap
        return out, x
    r0, _ = row(0)
    r0[1:] = r0[1:]
    r1, end = row(.2)
    H = .86
    # numbers: a little skyline of bars on each token
    bars = []
    for (e, b), (w, k) in zip(T, WORDS):
        n = max(5, int(k / .2))
        bars.append([(block(k / n * .62, .1, 1, parent=e, loc=((i + .5) * k / n - k / 2, 0, H), bevel=0, mat=paper("mist")), random.uniform(.12, .62), random.uniform(.12, .7)) for i in range(n)])
    hot = [block(b[0].dimensions.x, .1, 1, parent=T[4][0], loc=b[0].location, bevel=0, mat=paper("orange")) for b in bars[4]]
    # a sketch of the space the numbers describe
    M = [Vector(p) for p in ((-3.9, 1.6, 1.15), (-1.75, 3.1, 1.75), (.1, -.35, .5), (2.75, .9, 1.35), (3.0, 3.6, 2.35))]
    near = [(("sky", -1.3, .5, .15), ("moon", -.75, -1.0, -.45), ("day", 1.1, .3, .5)), (("petals", -1.45, .2, .55), ("garden", 1.6, .2, .6), ("leaves", 1.35, -.7, -.4)),
            (("build", -1.35, -.1, .1), ("create", 1.4, -.25, .3), ("grow", -.95, -1.0, -.2)), (("meal", 1.25, -.1, .3), ("lunch", 1.0, -1.0, -.4), ("bread", -1.2, -.35, -.1)), (("with", -1.1, .4, .3), ("into", 1.15, .3, .1), ("of", 1.0, -.6, -.55))]
    tags = []
    for m, group in zip(M, near):
        for w, dx, dy, dz in group:
            e = empty(m + Vector((dx, dy, dz)))
            k = .16 * len(w) + .24
            block(k, .06, .42, "mist", parent=e, bevel=.012)
            text(w, .27, "ink", (0, -.037, .22), UP, e)
            post = block(.025, .025, 1, "grey", bevel=0)
            tags.append((e, post, random.random()))
    posts = [block(.04, .04, 1, "grey", bevel=0) for _ in T]
    # context: strips carry something from earlier tokens to later ones
    arcs = []
    for j in range(1, 5):
        for i in range(j):
            into = j == 4
            n = 40
            o = mesh([(0, 0, 0)] * (2 * (n + 1)), [(2 * q, 2 * q + 2, 2 * q + 3, 2 * q + 1) for q in range(n)], "orange" if into else "mist", .014)
            w = {0: .12, 1: .2, 2: .3, 3: .34}[i] * .62 if into else .035
            arcs.append((o, i, j, w, n, into))
    # the scores: a few likely tokens, and the rest of the vocabulary behind
    cx = [end + 1.1 + i * 2.12 for i in range(4)]
    cw = 1.8
    cols = []
    for (w, p, pc), x in zip(NEXT, cx):
        c = block(1.1, .5, 3.4, "mist", (x, 2.1, -3.42), bevel=.02)
        lab = empty((x, 1.78, 0))
        text(f"{pc}%", .42, "white", (0, 0, 0), UP, lab, SANS)
        cap = tile(w, .235 * len(w) + .32, "live" if w == "sunlight" else "white", .46, .72, .2)
        cols.append((c, lab, cap, .35 + p * 2.7, x))
    crowd = []
    for i in range(150):
        x, y = random.uniform(-7.5, 11), random.uniform(3.6, 8.2)
        crowd.append((block(.2, .2, 1.2, "grey", (x, y, -1.25), bevel=0), random.uniform(.05, .3), random.random()))
    nx = end + 1.32
    mid = (cx[0] + cx[3]) / 2
    if TALL:
        K = [(0, (-1.1, -15.5, 4.2), (-1.1, 0, .75)), (.17, (-1.1, -15.4, 4.6), (-1.1, 0, .75)), (.25, (-1.1, -15.2, 4.6), (-1.1, 0, .9)), (.33, (-.4, -18.6, 8.2), (-.3, 1.2, 1.2)), (.42, (.4, -18.4, 8.4), (-.3, 1.2, 1.2)),
             (.5, (-1.1, -15.2, 4.2), (-1.1, 0, 1.1)), (.62, (-1.1, -15.0, 4.4), (-1.1, 0, 1.1)), (.72, (mid - .4, -14.6, 4.6), (mid - .4, 1, 1.35)), (.82, (mid - .4, -14.4, 4.6), (mid - .4, 1, 1.35)), (.93, (.2, -20.4, 5.4), (.2, 0, .8)), (1, (.2, -20.2, 5.4), (.2, 0, .8))]
        cam.data.lens = 58
        cam.data.sensor_fit = "HORIZONTAL"
    else:
        K = [(0, (-3.0, -9.0, 3.1), (-1.1, 0, -.15)), (.17, (-1.8, -9.2, 3.5), (-1.1, 0, -.1)), (.25, (-1.1, -9.2, 3.4), (-1.1, 0, .1)), (.33, (-1.3, -10.8, 5.4), (-.3, 1.1, .45)), (.42, (.7, -10.6, 5.6), (-.3, 1.1, .45)),
             (.5, (.0, -9.3, 3.5), (-1.1, 0, .35)), (.62, (-.7, -9.2, 3.3), (-1.1, 0, .35)), (.72, (2.6, -11.6, 3.7), (3.9, 1, .55)), (.82, (3.1, -11.5, 3.6), (3.9, 1, .55)), (.93, (1.0, -11.2, 3.5), (.2, 0, .0)), (1, (.6, -11.3, 3.6), (.2, 0, .0))]
        cam.data.lens = 31

    def camera(t):
        i = max(0, min(len(K) - 2, sum(t >= k[0] for k in K) - 1))
        a, b = K[i], K[i + 1]
        k = move(t, a[0], b[0])
        aim(cam, mix(a[1], b[1], k), mix(a[2], b[2], k))

    def stand(o, z):
        """A post under something at height z."""
        o.scale.z = max(.001, z)
        o.hide_render = z < .03

    def up(t):
        camera(t)
        cut = move(t, .05, .13)
        lie = 1 - move(t, .02, .12)
        mapk = move(t, .27, .345) - move(t, .435, .5)
        for i, (e, b) in enumerate(T):
            u = move(t, .045 + i * .012, .115 + i * .012)
            p = Vector((mix(r0[i], r1[i], u), 0, .34 * math.sin(u * TAU / 2)))
            s = .02 * i
            m = move(t, .27 + s * .4, .335 + s * .4) - move(t, .43 + s * .3, .49 + s * .3)
            q = hop(p, M[i], m, .5)
            e.location = q
            e.rotation_euler = (-lie * .9 * 0, 0, (.05, -.06, .04, -.05, .06)[i] * math.sin(u * TAU / 2) * 2)
            posts[i].location = (q.x, q.y + .02, 0)
            stand(posts[i], q.z if m > .05 else 0)
            # the numbers rise, stay through the map and the context step, then fold away before the scores
            for bi, (o, h1, h2) in enumerate(bars[i]):
                g = back(seg(t, .19 + i * .008 + bi * .003, .24 + i * .008 + bi * .003))
                h = h1
                if i:
                    c = move(t, .54 + i * .012, .6 + i * .012)
                    h = mix(h1, h2, c)
                h *= max(0, g) * (1 - move(t, .66, .7))
                o.scale.z = max(.001, h)
                o.hide_render = h < .01
                if i == 4:
                    k = move(t, .55, .62)
                    hh = h * k
                    hot[bi].location = (o.location.x, -.004, H)
                    hot[bi].scale = (1.02, 1.1, max(.001, hh * 1.002))
                    hot[bi].hide_render = hh < .01
            tint(b, 0)
        tint(T[4][1], .0)
        for e, post, r in tags:
            k = back(seg(t, .325 + r * .03, .365 + r * .03)) * (1 - move(t, .425, .45))
            e.scale = (max(.001, k),) * 3
            for c in e.children:
                c.hide_render = k < .01
            post.location = (e.location.x, e.location.y + .02, 0)
            stand(post, e.location.z * clamp(k) if k > .01 else 0)
        for o, i, j, w, n, into in arcs:
            a = .5 + (.0 if not into else .025) + i * .006 + (j - 1) * .004
            g0, g1 = move(t, .64, .685), move(t, a, a + .055)
            pa, pb = T[i][0].location + Vector((0, 0, H + .05)), T[j][0].location + Vector((0, 0, H + .05))
            hgt = .2 + .26 * (j - i) if into else .02 + .1 * (j - i)
            o.hide_render = g1 - g0 < .01
            y = -.12 if into else .1
            pa = pa + Vector((.1, 0, .0)); pb = pb + Vector((-.45 + i * .26 if into else -.2, 0, 0))
            for q in range(n + 1):
                k = mix(g0, g1, q / n)
                p = mix(pa, pb, k)
                p.z += (hgt + .45) * math.sin(k * TAU / 2) ** .8 if 0 < k < 1 else 0
                o.data.vertices[2 * q].co = p + Vector((0, y - w / 2, 0))
                o.data.vertices[2 * q + 1].co = p + Vector((0, y + w / 2, 0))
            o.data.update()
        for o, h, r in crowd:
            k = move(t, .68 + r * .03, .73 + r * .03) - move(t, .86 + r * .03, .9 + r * .03) + move(t, .95 + r * .02, .985 + r * .01) * .9
            o.location.z = -1.25 + h * k + .04 * k
            o.hide_render = k < .01
        for i, (c, lab, (ce, cb), h, x) in enumerate(cols):
            g = max(0, back(seg(t, .69 + i * .012, .755 + i * .012), 1.1)) * (1 - move(t, .87, .92))
            top = h * g
            c.location.z = -3.42 + top
            c.hide_render = g < .01
            k = seg(t, .69 + i * .012, .74 + i * .012) * (1 - move(t, .84, .87))
            lab.location.z = .26 if h > 1.2 else top + .72 + .3
            lab.location.y = 1.83
            lab.scale = (max(.001, ease(clamp(k))),) * 3
            for ch in lab.children:
                ch.hide_render = k < .01
                ch.data.materials[0] = paper("ink" if h > 1.2 else "white", .3)
            home = Vector((x, 2.1, top))
            if i == 0:
                pk = move(t, .83, .905)
                tint(cb, move(t, .79, .82))
                ce.location = hop(home, Vector((nx, 0, 0)), pk, .7) if pk > 0 else home
                s = ease(clamp(seg(t, .69, .74)))
                # it lands the same size as the rest of the row
                z = s * mix(1, .86 / .72, pk)
                ce.scale = (max(.001, z),) * 3
            else:
                s = ease(clamp(seg(t, .69 + i * .012, .74 + i * .012))) * (1 - move(t, .86, .9))
                ce.location = home
                ce.scale = (max(.001, s),) * 3
            for ch in ce.children:
                ch.hide_render = s < .01
    return up
