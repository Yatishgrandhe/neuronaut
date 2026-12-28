"""The paper models, one per lesson plus a few page pictures. t = 0 is the still picture; motion returns to it."""
import math, random
from mathutils import Vector, Matrix
import bpy
from paper import *

UP = (TAU / 4, 0, 0)  # stand a flat sheet up, facing the camera


def f1():
    """A family of techniques: each tool comes out for its own job."""
    stage(cam=(-2.6, -9.0, 3.9), look=(0, 0, 1.62), lens=50)
    box = empty()
    box.rotation_euler.z = -0.32
    W, D, H = 3.2, 1.35, 1.35
    sheet(rrect(W, H, 0.03), 0.06, loc=(0, -D / 2, H / 2), rot=UP, parent=box)
    sheet(rrect(W, H + 1.1, 0.16), 0.06, holes=[rrect(1.1, 0.26, 0.13, cy=0.92)], loc=(0, D / 2, (H + 1.1) / 2), rot=UP, parent=box)
    for s in (-1, 1):
        sheet(rrect(D, H, 0.03), 0.06, loc=(s * W / 2, 0, H / 2), rot=(TAU / 4, 0, TAU / 4), parent=box)
    block(W, D, 0.06, parent=box)
    hammer = [(-.09, 0), (.09, 0), (.1, 1.75), (.5, 1.72), (.5, 2.12), (.12, 2.14), (-.12, 2.14), (-.42, 2.05), (-.66, 1.78), (-.36, 1.8), (-.1, 1.75)]
    wr = [(-.11, 0), (.11, 0), (.11, 1.55)] + ring(.33, 20, 0, 1.86, -1.0, 1.12) + [(.13, 1.92), (0, 1.8), (-.13, 1.92)] + ring(.33, 20, 0, 1.86, TAU / 2 - 1.12, TAU / 2 + 1.0) + [(-.11, 1.55)]
    saw = [(-.27, 0)] + [p for i in range(13) for p in ((.27 - .012 * i, .15 + i * .14), (.36 - .012 * i, .22 + i * .14))] + [(.1, 2.05), (-.2, 2.08)]
    drv = ring(.09, 8, 0, .08, TAU / 2, TAU) + [(.06, .9), (.2, 1.02), (.23, 1.2), (.23, 1.75), (.15, 1.98), (-.15, 1.98), (-.23, 1.75), (-.23, 1.2), (-.2, 1.02), (-.06, .9)]
    tools, Z = [], .62
    for pts, hue, x, y, a, s in ((hammer, "mist", -.98, .1, .1, 1), (wr, "grey", -.3, -.12, -.06, .98), (saw, "mist", .38, .12, -.12, .98), (drv, "orange", 1.0, -.15, -.2, 1)):
        holes = [rrect(.09, .5, .045, cy=1.48)] if hue == "orange" else ()
        o = sheet(pts, .1, hue, holes, box, (x, y, Z), (TAU / 4, a, 0), bevel=.014)
        o.scale = (s, s, s)
        tools.append((o, x, a))

    def up(t):
        for i, (o, x, a) in enumerate(tools):
            b = .02 + i * .225
            k = move(t, b, b + .12) - move(t, b + .15, b + .27)
            o.location.z = Z + .95 * k
            o.rotation_euler.y = a * (1 - k) + .22 * math.sin(k * TAU / 2) * (1 if i % 2 else -1)
    return up


def leaf(kind):
    if kind == 0:  # oval
        return [(.36 * math.sin(a) * (1 + .1 * math.cos(a)), .56 * math.cos(a)) for a in [i / 48 * TAU for i in range(48)]]
    if kind == 1:  # fern: stepped
        r = [(0.05, -.62), (.07, -.4)]
        for i in range(5):
            y = -.36 + i * .19
            w = .4 - .062 * i
            r += [(w, y + .1), (w * .9, y + .18), (.09, y + .15)]
        r += [(0, .74)]
        return r + [(-x, y) for x, y in reversed(r[:-1])]
    half = [(0.03, -.62), (.03, -.3), (.3, -.38), (.24, -.22), (.62, -.12), (.5, .0), (.6, .22), (.38, .16), (.32, .28), (.16, .14), (.22, .48), (.12, .44), (0, .72)]
    return half + [(-x, y) for x, y in reversed(half[:-1])]


def tray(parent, w=1.5, d=1.25, h=.42):
    k = .24
    lo, hi = [(-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)], []
    hi = [(x + math.copysign(k, x), y + math.copysign(k, y)) for x, y in lo]
    v = [(x, y, .04) for x, y in lo] + [(x, y, h) for x, y in hi]
    return mesh(v, [(0, 1, 2, 3), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], "white", .05, parent=parent, bevel=.008)


def f2():
    """Learning from examples: try a tray, no; try the next, no; then the one whose examples match."""
    stage(cam=(0, -7.6, 6.0), look=(0, -.35, .2), lens=46)
    xs, piv = (-2.15, 0, 2.15), []
    random.seed(4)
    for i, x in enumerate(xs):
        p = empty((x, .5, 0))
        p.rotation_euler.z = (.1, 0, -.1)[i]
        tray(p)
        for j in range(3):
            o = sheet(leaf(i), .035, "white" if j != 1 else "mist", loc=(random.uniform(-.24, .24), random.uniform(-.12, .14), .16 + j * .1), rot=(random.uniform(-.14, .14), random.uniform(-.2, .2), random.uniform(-.7, .7)), parent=p)
            o.scale = (.95,) * 3
        piv.append(p)
    lf = sheet(leaf(2), .045, "orange", bevel=.01)
    home, hr = Vector((.75, -1.55, .06)), Vector((.02, 0, .35))
    pts = [home, Vector((-2.15, .45, 1.35)), Vector((0, .45, 1.35)), Vector((2.15, .4, .56)), home]
    rots = [hr, Vector((.5, .1, -.1)), Vector((.5, -.1, .1)), Vector((.12, .06, -.25)), hr]
    times = [(.06, .2), (.32, .44), (.55, .68), (.86, .98)]
    hs = [1.0, .5, .9, .9]

    def up(t):
        i = sum(t >= a for a, _ in times) - 1
        if i < 0:
            lf.location, lf.rotation_euler = home, hr
        else:
            k = move(t, *times[i])
            lf.location = hop(pts[i], pts[i + 1], k, hs[i])
            lf.rotation_euler = mix(rots[i], rots[i + 1], k)
        for i, (a, b) in enumerate(((.2, .33), (.44, .56))):  # the wrong trays say no
            s = seg(t, a, b)
            piv[i].location.x = xs[i] + .09 * math.sin(s * TAU * 2.5) * math.sin(s * TAU / 2)
        s = seg(t, .66, .8)
        piv[2].location.z = -.0 + .07 * math.sin(s * TAU / 2)
    return up


def f3():
    """One token at a time: likely options rise, one is picked and joins the row, and it starts again."""
    stage(cam=(2.0, -9.4, 3.7), look=(1.35, 0, 1.15), lens=46)
    S, G = .92, 1.12
    X = lambda i: 1.95 - G * i  # i = 0 is the newest
    sheet(rrect(16, 1.35, .05), .04, "mist", loc=(-4.6, 0, .02))
    row = [block(S, S, S, "white", (X(i), 0, .05)) for i in range(1, 9)]
    new = block(S, S, S, "orange", (X(0), 0, .05))
    pick = block(S, S, S, "orange")
    fresh = block(S, S, S, "white")
    hts, bars = (.62, 1.7, .95, .3), []
    for i, h in enumerate(hts):
        bars.append(block(.62, .3, 2.2, "mist" if i != 1 else "grey", (2.0 + i * .84, 1.55, -2.21)))

    def up(t):
        s = move(t, .06, .24)
        for i, o in enumerate(row):
            o.location.x = X(i + 1) - G * s
        # the newest token turns over as it joins the others: orange face down, white up
        fl = move(t, .06, .24)
        new.location.x = X(0) - G * s
        fresh.location = (X(0) - G * s, 0, .05)
        w = clamp(fl * 1.0)
        new.scale = (1, 1, max(.001, 1 - w)); new.location.z = .05 + S * w
        fresh.scale = (.999, .999, max(.001, w))
        new.hide_render = w > .995
        fresh.hide_render = w < .005
        r = 0
        for i, (b, h) in enumerate(zip(bars, hts)):
            k = back(seg(t, .26 + i * .03, .46 + i * .03)) - move(t, .82, .96)
            b.location.z = -2.21 + h * max(0, k)
            if i == 1:
                r = b.location.z + 2.2
        # the picked token rides up on the likeliest bar, then hops to the end of the row
        a, b = Vector((2.84, 1.55, r)), Vector((X(0), 0, .05))
        k = move(t, .6, .78)
        pick.location = hop(a, b, k, .75)
        pick.rotation_euler.z = k * TAU / 4
        g = back(seg(t, .3, .44))
        pick.scale = (max(.001, g),) * 3
        pick.hide_render = t < .3
    return up


def f4():
    """Strong where there is support (lots of examples), weak where there is none."""
    stage(cam=(-1.0, -10.4, 3.4), look=(.1, 0, 1.1), lens=43)
    H = 1.35
    posts = [-3.3, -2.55, -1.8, -1.05, -.3]
    for x in posts + [3.4]:
        block(.3, 1.0, H - .02, "white", (x, 0, 0))
    block(1.0, 1.15, H, "white", (3.6, 0, 0))
    N, x0, x1 = 90, -3.7, 3.3
    deck = mesh([(x0 + (x1 - x0) * i / N, y, H) for i in range(N + 1) for y in (-.46, .46)], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(N)], "mist", .05, smooth=False)
    sheet([(0, 0), (.05, 0), (.05, 1.5), (0, 1.5)], .05, "white", loc=(3.75, 0, H), rot=UP)
    sheet([(0, 0), (.82, -.27), (0, -.55)], .04, "orange", loc=(3.79, 0, H + 1.48), rot=UP)
    B = .34
    b = ball(B)
    a0, a1 = -.3, 3.3

    def z(x, bx, w):
        if x <= a0:
            return H
        u = (x - a0) / (a1 - a0)
        base = .12 * 4 * u * (1 - u)
        ub = clamp((bx - a0) / (a1 - a0), .001, .999)
        tri = u / ub if u < ub else (1 - u) / (1 - ub)
        return H - base - w * tri ** 1.25

    def up(t):
        # quick over the posts, slow and stuck past them, then back
        go = move(t, .04, .3)
        far = move(t, .3, .5)
        ret = move(t, .68, .96)
        wob = math.sin(seg(t, .48, .68) * TAU * 2) * .07 * (1 - seg(t, .48, .68))
        x = mix(mix(-3.2, -.2, go), 1.25, far) + wob
        x = mix(x, -3.2, ret)
        w = 1.0 * clamp((x - a0) / 1.5) ** 1.2
        for i in range(N + 1):
            xx = x0 + (x1 - x0) * i / N
            zz = z(xx, max(x, a0 + .01), w)
            deck.data.vertices[2 * i].co.z = zz
            deck.data.vertices[2 * i + 1].co.z = zz
        deck.data.update()
        b.location = (x, 0, z(x, max(x, a0 + .01), w) + B + .02)
        b.rotation_euler.y = (x + 3.2) / B
    return up


def jig(tabs, s=1.25):
    """A square jigsaw piece. tabs: right, top, left, bottom; 1 out, -1 in, 0 flat."""
    h, out = s / 2, []
    for i, k in enumerate(tabs):
        a = i * TAU / 4
        e = [(h, -h)]
        if k:
            r = .19 * s
            cx = h + k * r * .72
            th = math.acos(.72)
            pts = ring(r, 26, 0, 0, TAU / 2 + th, TAU * 1.5 - th)
            e += [(cx + k * p[0], p[1]) for p in pts]
        ca, sa = round(math.cos(a)), round(math.sin(a))
        out += [(x * ca - y * sa, x * sa + y * ca) for x, y in e]
    return out


def t1():
    """Role, context, task, format: four pieces make one clear request."""
    stage(cam=(1.6, -6.6, 5.6), look=(.05, .05, .1), lens=52)
    s, p = 1.5, empty((0, 0, .1))
    p.rotation_euler.z = .3
    spec = [((-1, 1), (1, 0, 0, -1), "white"), ((1, 1), (0, 0, -1, 1), "mist"), ((-1, -1), (-1, 1, 0, 0), "white"), ((1, -1), (0, -1, 1, 0), "orange")]
    P = [(sheet(jig(tb, s), .12, hue, parent=p, bevel=.018), Vector((x * s / 2, y * s / 2, 0)), Vector((x, y, 0))) for (x, y), tb, hue in spec]

    def up(t):
        for i, (o, h, d) in enumerate(P):
            k = move(t, .06, .26) - move(t, .4 + i * .12, .54 + i * .12)
            o.location = h + d * (.62 * k) + Vector((0, 0, (.35 + .12 * i) * math.sin(k * TAU / 4)))
            o.rotation_euler = (.16 * k * d.y, -.16 * k * d.x, (.34, -.28, -.4, .3)[i] * k)
    return up


def t2():
    """Drafts, then the one that flies: the sheet is folded again, a bit better each step."""
    stage(cam=(-2.4, -7.6, 4.7), look=(.1, 0, .55), lens=50)
    random.seed(8)
    for r, loc, hue in ((.52, (-2.35, .75, .4), "white"), (.4, (-1.5, 1.7, .3), "mist")):
        o = ball(r, hue, loc)
        for v in o.data.vertices:
            v.co *= random.uniform(.74, 1.12)
    W, L, c = 1.15, 1.6, .3
    # one half of the sheet, cut along its creases. nose is +y
    half = [([(0, L), (0, L - W)], False)]
    flap_line = lambda x: L - x  # crease from the nose out to the edge
    polys = []
    polys.append(([(0, -L), (c, -L), (c, flap_line(c)), (0, L)], False, False))
    polys.append(([(c, -L), (W, -L), (W, flap_line(W)), (c, flap_line(c))], False, True))
    m = lambda x, y: (L - y, L - x)  # mirror in the crease
    polys.append(([m(*q) for q in [(0, L), (c, L - c), (c, L - W), (0, L - W)]], True, False))
    polys.append(([m(*q) for q in [(c, L - c), (W, L - W), (c, L - W)]], True, True))
    obs = []
    piv = empty()
    for sgn in (-1, 1):
        for pts, flap, wing in polys:
            f = tuple(range(len(pts))) if sgn > 0 else tuple(reversed(range(len(pts))))
            obs.append((mesh([(x * sgn, y, 0) for x, y in pts], [f], "orange", .026, parent=piv), pts, flap, wing, sgn))

    def rot(p, o, ax, a):
        return Matrix.Rotation(a, 3, ax) @ (p - o) + o

    def fold(k1, k2, k3):
        for ob, pts, flap, wing, s in obs:
            for v, (x, y) in zip(ob.data.vertices, pts):
                p = Vector((x, y, 0))
                if flap:
                    p = rot(p, Vector((0, L, 0)), Vector((1, -1, 0)).normalized(), k1 * (TAU / 2 - .03))
                    p.z += .028 * k1
                if wing:
                    p = rot(p, Vector((c, 0, 0)), Vector((0, 1, 0)), k3 * 1.42)
                p = rot(p, Vector((0, 0, 0)), Vector((0, 1, 0)), -k2 * 1.36)
                v.co = (p.x * s, p.y, p.z)
            ob.data.update()

    rest = (Vector((.7, -.15, .16)), Vector((0, 0, -.75)))

    def up(t):
        fly = seg(t, .1, .32)
        if t < .33:
            fold(1, 1, 1)
            k = fly * fly
            piv.location = rest[0] + Vector((6.4 * k, 5.2 * k, 3.4 * k + .5 * math.sin(min(1, fly * 2) * TAU / 4)))
            piv.rotation_euler = Vector((.42 * math.sin(fly * TAU / 4), -.5 * k, rest[1].z))
        else:
            k = move(t, .33, .46)
            fold(move(t, .46, .62), move(t, .64, .78), move(t, .8, .92))
            piv.location = mix(Vector((-1.2, -5.6, .5)), rest[0], k)
            piv.location.z = mix(.05, rest[0].z, move(t, .64, .8)) + .5 * (1 - k)
            piv.rotation_euler = (0, 0, mix(.6, rest[1].z, k))
    return up


def t3():
    """Check each claim: most hold up, and one turns out to be invented."""
    stage(cam=(.6, -7.2, 6.3), look=(0, .05, .1), lens=50)
    cards = []
    for i, (x, r) in enumerate(((-2.1, .12), (0, 0), (2.1, -.12))):
        p = empty((x, .35, .07))
        p.rotation_euler.z = r
        sheet(rrect(1.6, 2.15, .1), .05, "white", parent=p)
        if i == 1:
            sheet(rrect(1.6, 2.15, .1), .05, "orange", holes=[rrect(.86, .86, .43, 14)], parent=p, loc=(0, 0, -.052))
        for j in range(5):
            w = (1.1, .95, 1.1, .8, .5)[j]
            sheet(rrect(w, .1, .04, 4), .02, "grey", parent=p, loc=(-.55 + w / 2, .66 - j * .27, .035), bevel=.004)
        cards.append(p)
    tabs = [sheet(rrect(.5, .62, .08), .05, "gold", loc=(x, 1.0, .02)) for x in (-2.02, 2.02)]
    g = empty()
    sheet(ring(.86, 90), .13, "mist", holes=[ring(.68, 90)], parent=g, bevel=.025)
    h = sheet(rrect(.24, 1.5, .1), .15, "mist", parent=g, loc=(.98, -1.18, 0), rot=(0, 0, .7), bevel=.025)

    def up(t):
        A, B, C = Vector((0, .3, 1.15)), Vector((2.1, .4, 1.0)), Vector((-2.1, .4, 1.0))
        k1, k2, k3 = move(t, .08, .22), move(t, .4, .58), move(t, .76, .9)
        q = mix(A, B, k1)
        q = mix(q, C, k2)
        q = mix(q, A, k3)
        g.location = q + Vector((0, 0, .1 * math.sin(t * TAU)))
        g.rotation_euler = (.1, .1 * math.sin(t * TAU), .06 * math.sin(t * TAU))
        # t = 0: the middle card already shows its orange back; it turns face up once the lens has gone, and over again on return
        f = 1 - move(t, .18, .34) + move(t, .84, .98)
        cards[1].rotation_euler.y = f * TAU / 2
        cards[1].location.z = .08 + .95 * math.sin(clamp(f if f <= 1 else 1) * TAU / 2)
        tabs[1].location.y = 1.0 + .78 * (back(seg(t, .24, .34)) - move(t, .9, .99))
        tabs[0].location.y = 1.0 + .78 * (back(seg(t, .6, .7)) - move(t, .9, .99))
    return up


def t4():
    """A hint fills in the next step. The climbing is still yours."""
    stage(cam=(-1.8, -10.0, 4.3), look=(-.25, 0, 1.35), lens=46)
    n, W, R = 6, .95, .42
    for i in range(n):
        if i != 3:
            block(W - .03, 1.5, R * (i + 1), "white" if i % 2 == 0 else "mist", (-2.5 + i * W, 0, 0), bevel=.02)
    sheet(rrect(.07, 1.3, .02), .05, "white", loc=(2.6, .4, R * n + .65), rot=UP)
    sheet([(0, 0), (-.8, -.26), (0, -.52)], .04, "gold", loc=(2.57, .4, R * n + 1.28), rot=UP)
    step = block(W - .03, 1.5, R, "gold", bevel=.02)
    sx = -2.5 + 3 * W
    B = .3
    b = ball(B)
    P = [Vector((-3.75, -.1, B))] + [Vector((-2.5 + i * W, -.1, R * (i + 1) + B)) for i in range(n)]
    hops = [(.05, .13), (.14, .22), (.23, .31), (.5, .58), (.59, .67), (.68, .76)]

    def up(t):
        k = move(t, .36, .48) - move(t, .84, .97)
        step.location = (sx, mix(-2.3, 0, k), mix(0, R * 3, move(t, .36, .42) - move(t, .9, .97)))
        i = sum(t >= a for a, _ in hops) - 1
        p = P[0]
        if i >= 0:
            p = hop(P[i], P[i + 1], seg(t, *hops[i]), .5)
        if t >= .8:  # down again to have another go
            u = seg(t, .8, .99)
            p = hop(P[6], P[0], u, 1.5)
        if .31 < t < .5:
            p = P[3] + Vector((.06 * math.sin(seg(t, .31, .4) * TAU), 0, 0))
        b.location = p
        b.rotation_euler.y = (p.x + 3.75) / B
    return up


def e1():
    """A level balance: help on one side, your own thinking on the other."""
    stage(cam=(-1.0, -10.8, 3.0), look=(0, 0, 2.05), lens=48)
    H = 3.35
    mesh([(-.85, -.6, 0), (.85, -.6, 0), (.85, .6, 0), (-.85, .6, 0), (-.5, -.35, .4), (.5, -.35, .4), (.5, .35, .4), (-.5, .35, .4)], [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], "white", 0, bevel=.02)
    sheet([(-.24, 0), (.24, 0), (.13, H + .25), (-.13, H + .25)], .3, "white", loc=(0, 0, .35), rot=UP, bevel=.02)
    beam = empty((0, -.24, H))
    prof = [(-2.4, -.07), (-2.4, .09), (-1.2, .14), (-.3, .2), (0, .27), (.3, .2), (1.2, .14), (2.4, .09), (2.4, -.07), (1.2, -.09), (.3, -.13), (0, -.17), (-.3, -.13), (-1.2, -.09)]
    sheet(prof, .1, "gold", parent=beam, rot=UP, bevel=.015)
    sheet(ring(.2, 40), .12, "orange", parent=beam, rot=UP, loc=(0, -.09, .03))
    pans = []
    for s in (-1, 1):
        p = empty()
        for dx in (-1, 1):
            a = Vector((0, 0, 0)); e = Vector((dx * .72, 0, -1.55))
            sheet([(0, -.015), (e.length, -.015), (e.length, .015), (0, .015)], .03, "white", parent=p, rot=(TAU / 4, math.atan2(-e.z, e.x), 0), bevel=.004)
        r = ring(.8, 48, 0, 0, TAU / 2, TAU)
        n, vs, fs = 40, [], []
        for j in range(9):
            q = j / 8
            rr, zz = .8 * math.cos((1 - q) * TAU / 4 * .82 + .0), -1.55 - .34 * math.sin((1 - q) * TAU / 4)
            vs += [(rr * math.cos(TAU * i / n), rr * math.sin(TAU * i / n), zz) for i in range(n)]
        for j in range(8):
            fs += [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for i in range(n)]
        fs.append(tuple(reversed(range(n))))
        mesh(vs, fs, "white", .03, parent=p, smooth=True)
        d = sheet(ring(.6, 64), .24, "white" if s < 0 else "orange", parent=p, rot=UP, loc=(0, 0, -1.2), bevel=.03)
        pans.append((p, s, d))

    def up(t):
        # your own thinking is lifted out: the balance tips. put it back: it settles level
        out = move(t, .08, .24) - move(t, .5, .66)
        tip = .17 * (1 - math.exp(-7 * seg(t, .16, .5)) * math.cos(seg(t, .16, .5) * TAU * 1.6)) if t < .6 else 0
        if t >= .6:
            u = seg(t, .6, 1)
            tip = .17 * math.exp(-5.5 * u) * math.cos(u * TAU * 2) * (1 - ease(u))
        beam.rotation_euler.y = tip
        for p, s, d in pans:
            v = Matrix.Rotation(tip, 3, "Y") @ Vector((s * 2.33, 0, 0))
            p.location = beam.location + v
            p.rotation_euler.y = -tip * .25
            if s < 0:
                d.location.z = -1.2 + 1.0 * out + (0 if out == 0 else 0)
                d.location.y = -.9 * out
    return up


def e2():
    """Tool, maker, date, prompt: four slips on the page, then a clean page for the next one."""
    stage(cam=(0, -7.0, 5.9), look=(0, -.1, .15), lens=50)
    W, D = 2.35, 3.1
    p = empty((0, 0, .05))
    p.rotation_euler.z = -.12
    sheet(rrect(2 * W + .26, D + .24, .1), .06, "orange", parent=p)
    N = 30

    def flat(u, s):  # a page's rest profile: high at the spine, easing to the table
        return Vector((s * u * W, 0, .34 * math.exp(-u * 5.5) * (1 - math.exp(-u * 40)) + .16 - .06 * u))

    for s in (-1, 1):
        for lift in range(3):
            vs = [tuple(flat(i / N, s) * (1 if True else 1) + Vector((s * -.015 * lift, y * (1 - .004 * lift), -.028 * lift))) for i in range(N + 1) for y in (-D / 2, D / 2)]
            mesh(vs, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(N)], "white" if lift % 2 == 0 else "mist", .012, parent=p, smooth=True)

    def page(u, k):
        """Point u along the turning page, k = 0 right, 1 left. It curls as it goes."""
        a, b = flat(u, 1), flat(u, -1)
        th = k * TAU / 2
        curl = math.sin(th) * 1.1
        x = z = 0.0
        m = 14
        for j in range(m):
            q = (j + .5) / m * u
            an = th + curl * (.55 - q) * -1.0
            x += math.cos(an) * W * u / m
            z += math.sin(an) * W * u / m
        c = Vector((x, 0, abs(z)))
        e = math.sin(th) ** .6 if 0 < k < 1 else 0
        return mix(mix(a, b, 0 if k < .5 else 1), c, e) + Vector((0, 0, .02))

    def strip(u0, u1, v0, v1, hue, lift, m):
        o = mesh([(0, 0, 0)] * (2 * (m + 1)), [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(m)], hue, .014, parent=p, smooth=True)
        def pose(k, dz=0.0):
            for i in range(m + 1):
                u = u0 + (u1 - u0) * i / m
                c = page(u, k)
                d = (page(min(1, u + .01), k) - page(max(0, u - .01), k)).normalized()
                n = Vector((-d.z, 0, d.x))
                for j, v in enumerate((v0, v1)):
                    o.data.vertices[2 * i + j].co = c + n * lift + Vector((0, v, dz))
            o.data.update()
        return o, pose
    pg = strip(0, 1, -D / 2, D / 2, "white", 0, N)
    ribbon = sheet([(-.11, 0), (.11, 0), (.11, -.75), (0, -.6), (-.11, -.75)], .03, "gold", parent=p, loc=(-.35, -D / 2 + .02, .05))
    slips = [strip(.16, u1, 1.05 - i * .66 - .2, 1.05 - i * .66 + .2, h, .03, 10) for i, (u1, h) in enumerate(((.62, "grey"), (.8, "grey"), (.5, "grey"), (.86, "orange")))]

    def up(t):
        k = move(t, .12, .46)
        pg[1](k)
        turned = t > .47
        if turned:  # the page has landed and a fresh one is under it
            pg[1](1)
        for i, (o, pose) in enumerate(slips):
            if not turned:
                pose(k)
            else:
                b = .52 + i * .1
                q = seg(t, b, b + .12)
                o.hide_render = q <= 0
                pose(0, 2.6 * (1 - ease(q)) if q < 1 else 0)
        for o, _ in slips:
            if not turned:
                o.hide_render = False
        pg[0].hide_render = False
    return up


def e3():
    """A door made for one shape. The fix is to test with the others, then change the door."""
    stage(cam=(-2.6, -10.0, 4.3), look=(0, -.1, 1.2), lens=46)
    H = 2.7
    sheet([(-3.1, 0), (3.1, 0), (3.1, H), (-3.1, H)], .1, "white", holes=[ring(.72, 72, -1.35, .92), [(.7, .06), (2.1, .06), (2.1, 1.46), (.7, 1.46)]], loc=(0, .5, 0), rot=UP, bevel=.015)
    door = sheet(rrect(1.62, 1.66, .06), .06, "mist", rot=UP)
    b = ball(.56)
    c = block(1.08, 1.08, 1.08, "grey", bevel=.02)

    def up(t):
        door.location = (mix(1.4, 1.4, 0), .4, .86 + 1.72 * (move(t, .5, .62) - move(t, .84, .95)))
        # ball: straight through, and round again from the front
        def lane(o, x, r, a, z, y0=-1.55):
            y = y0
            if t > a:
                y = mix(y0, 3.4, ease(seg(t, a, a + .26)))
            if t > a + .27 and t > .8:
                y = mix(-7.5, y0, 1 - (1 - seg(t, .8, .99)) ** 3)
            elif t > a + .27:
                y = 30
            o.location = (x, y, z)
            return y
        y = lane(b, -1.35, .56, .06, .58)
        b.rotation_euler.x = -(y + 1.55) / .56 if y < 20 else 0
        bump = seg(t, .3, .48)
        if t < .5:
            s = math.sin(clamp(bump * 1.6) * TAU / 2)
            c.location = (1.4, -1.45 + 1.17 * (s if bump < .3125 else max(0, s) ** 1.0), .01)
        else:
            lane(c, 1.4, 0, .6, .01, -1.45)
            if t < .6:
                c.location = (1.4, -1.45, .01)
    return up


def e4():
    """Close the shutters: what is private stays inside."""
    stage(cam=(-3.0, -9.2, 3.3), look=(0, -.1, 1.6), lens=48)
    h = empty()
    h.rotation_euler.z = .1
    W, D, H, R = 3.0, 2.2, 2.1, 3.35
    wins = [(-.95, 1.35), (.95, 1.35)]
    ww, wh = .66, .8
    front = [(-W / 2, 0), (W / 2, 0), (W / 2, H), (0, R), (-W / 2, H)]
    key = ring(.17, 30, 0, .92, -TAU / 4 + .42, TAU * .75 - .42) + [(-.14, .42), (.14, .42)]
    sheet(front, .08, "white", holes=[rrect(ww, wh, .04, cx=x, cy=z) for x, z in wins] + [key], loc=(0, -D / 2, 0), rot=UP, parent=h, bevel=.012)
    sheet(front, .08, "white", loc=(0, D / 2, 0), rot=UP, parent=h)
    for s in (-1, 1):
        sheet(rrect(D, H, .01), .08, "white", loc=(s * W / 2, 0, H / 2), rot=(TAU / 4, 0, TAU / 4), parent=h)
        a = math.atan2(R - H, W / 2)
        L = math.hypot(W / 2, R - H) + .35
        sheet(rrect(L, D + .4, .02), .08, "mist", loc=(s * (W / 4 + .1), 0, (R + H) / 2 - .02 + .06), rot=(0, s * a, 0), parent=h)
    glow = paper("#ffb347", .3, 1.0)
    sheet(rrect(W - .3, H - .2, .02), .02, "orange", loc=(0, -.35, H / 2 + .05), rot=UP, parent=h, mat=glow)
    sh = []
    for x, z in wins:
        for s in (-1, 1):
            hinge = empty((x + s * ww / 2, -D / 2 - .07, z), h)
            sheet(rrect(ww / 2, wh + .04, .03), .05, "mist", holes=[rrect(ww / 2 - .16, .05, .02, 3, cy=y) for y in (-.24, -.12, 0, .12, .24)], loc=(-s * ww / 4, 0, 0), rot=UP, parent=hinge, bevel=.008)
            sh.append((hinge, s))
    k = empty((0, 0, 0), h)
    sheet(ring(.26, 40), .08, "gold", holes=[ring(.13, 30)], rot=UP, parent=k, loc=(0, -.75, 0))
    block(.09, .75, .09, "gold", (0, -.32, -.045), k, .01)

    def up(t):
        shut = move(t, .36, .52) - move(t, .82, .96)
        for hinge, s in sh:
            hinge.rotation_euler.z = -s * (1 - shut) * 2.6
        g = move(t, .1, .24) - move(t, .62, .76)
        k.location = (0, mix(-D / 2 - 1.05, -D / 2 - .1, g), .9)
        k.rotation_euler.y = (move(t, .25, .35) - move(t, .54, .62)) * TAU / 4
    return up


def review():
    """Cards on a wheel: a missed one keeps coming back round."""
    stage(cam=(0, -8.4, 4.1), look=(0, 0, .95), lens=50)
    p = empty()
    sheet(ring(2.75, 120), .14, "mist", parent=p, loc=(0, 0, .07), bevel=.02)
    sheet(ring(1.1, 80), .3, "white", parent=p, loc=(0, 0, .2), bevel=.02)
    n = 10
    for i in range(n):
        a = i / n * TAU - TAU / 4
        q = empty((2.1 * math.cos(a), 2.1 * math.sin(a), .14), p)
        q.rotation_euler.z = a + TAU / 4
        o = i % 5 == 0
        sheet(rrect(1.02, 1.36, .1), .05, "orange" if o else "white", parent=q, loc=(0, 0, .7), rot=(TAU / 4 - .12, 0, 0))
        for j in range(3):
            sheet(rrect((.62, .5, .34)[j], .08, .03, 4), .02, "white" if o else "grey", parent=q, loc=(0, -.05 - .03 * j * -1 - .03, .98 - j * .22), rot=(TAU / 4 - .12, 0, 0), bevel=.004)

    def up(t):
        p.rotation_euler.z = TAU / 2 * t
    return up


def practice():
    stage(cam=(1.6, -7.4, 5.2), look=(0, 0, .3), lens=52)
    rs = [(2.3, 1.8, "white"), (1.78, 1.28, "mist"), (1.26, .76, "white")]
    R = [sheet(ring(a, 120), .16, h, holes=[ring(b, 120)], bevel=.02) for a, b, h in rs]
    c = sheet(ring(.74, 90), .2, "orange", bevel=.025)

    def up(t):
        for i, o in enumerate(R):
            o.location.z = .12 + .16 * (i + 1) * (.75 + .5 * math.sin(t * TAU - i * .8))
        c.location.z = .12 + .72 * (.8 + .4 * math.sin(t * TAU - 2.4))
    return up


def bubble(w, h, tail):
    r = rrect(w, h, .3, 10)
    k = len(r) * 3 // 4  # start of the bottom-right corner; the bottom edge runs just before it
    return r[:k] + [(tail * .15, -h / 2), (tail * .95 - .1, -h / 2 - .48), (tail * .15 - .45, -h / 2)][:: 1 if tail < 9 else -1][::-1] + r[k:]


def ask():
    stage(cam=(-1.2, -8.6, 3.2), look=(0, 0, 1.45), lens=52)
    A, B = empty((-1.15, .35, 1.75)), empty((1.1, -.45, 1.35))
    sheet(bubble(2.5, 1.6, -1), .12, "white", parent=A, rot=UP, bevel=.02)
    sheet(bubble(2.3, 1.4, 1), .12, "orange", parent=B, rot=UP, bevel=.02)
    for j, w in enumerate((1.6, 1.25, .8)):
        sheet(rrect(w, .13, .05, 5), .03, "grey", parent=A, rot=UP, loc=(-.85 + w / 2, -.08, .36 - j * .33), bevel=.006)
    dots = [sheet(ring(.13, 30), .05, "white", parent=B, rot=UP, loc=((j - 1) * .48, -.09, 0), bevel=.01) for j in range(3)]
    for p in (A, B):
        sheet([(-.03, 0), (.03, 0), (.03, 1.4), (-.03, 1.4)], .05, "mist", parent=None, loc=(p.location.x, p.location.y + .05, 0), rot=UP, bevel=.004)

    def up(t):
        A.rotation_euler.y = .05 * math.sin(t * TAU)
        B.rotation_euler.y = -.05 * math.sin(t * TAU + .7) + .05 * math.sin(.7)
        for j, d in enumerate(dots):
            u = (t * 2 - j * .13) % 1
            d.location.z = .2 * math.sin(clamp(u * 2.2) * TAU / 2)
    return up


from big import hero
from film import film

SCENES = {"hero": hero, "film": film, "f1-what-is-ai": f1, "f2-learning-from-data": f2, "f3-how-llms-work": f3, "f4-limits": f4, "t1-prompt-basics": t1, "t2-iterate": t2, "t3-verify": t3, "t4-ai-as-tutor": t4, "e1-integrity": e1, "e2-citing-ai": e2, "e3-bias": e3, "e4-privacy-impact": e4, "review": review, "practice": practice, "ask": ask}
