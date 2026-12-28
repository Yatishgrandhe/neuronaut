"""The lesson pictures, one per lesson plus three page pictures, built in the studio (studio.py).
t = 0 is the still picture; every motion, the camera's drift included, returns to it."""
import math, random
from mathutils import Vector, Matrix, noise
import bpy
from studio import *

UP = FRONT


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


def veins(kind, m, parent, z):
    """A copper midrib and side veins laid on a leaf."""
    tube([(0, -.6, z), (0, .1, z), (0, .52, z)], .011, m, parent)
    for i, y in enumerate((-.24, -.02, .2)):
        x = (.24, .22, .16)[i] * (1.5 if kind == 2 else 1)
        for s in (-1, 1):
            tube([(0, y, z), (s * x * .55, y + .07, z), (s * x, y + .17, z)], .0075, m, parent)


def f1():
    """A family of techniques: each tool comes out for its own job."""
    cam = scene(1, pos=(-3.3, -10.4, 4.7), look=(.02, 0, 1.4), lens=72, fstop=.24, focus=(.6, -.5, 1.4))
    I, C, S, W = M["ivory"], M["copper"], M["steel"], M["walnut"]
    box_ = empty()
    box_.rotation_euler.z = -.24
    BW, BD, BH, t = 3.5, 1.35, 1.15, .12
    box(BW, BD, .12, I, parent=box_, bevel=.04)
    for y in (-BD / 2, BD / 2):
        box(BW, t, BH, I, (0, y, 0), box_, .05)
        box(BW + .02, t + .03, .06, C, (0, y, BH - .05), box_, .015)
    for x in (-BW / 2 + t / 2, BW / 2 - t / 2):
        box(t, BD - t, BH, I, (x, 0, 0), box_, .05)
        box(t + .03, BD - t, .06, C, (x, 0, BH - .05), box_, .015)
    for x in (-1, 1):
        cx = x * (BW / 2 - .16)
        box(.34, .04, .34, C, (cx, -BD / 2 - .065, .02), box_, .012)
        box(.34, .04, .34, C, (cx, -BD / 2 - .065, BH - .39), box_, .012)
        for dz in (.08, .29, BH - .33, BH - .12):
            rivet((cx - x * .08, -BD / 2 - .09, dz), box_, .028, S)
            rivet((cx + x * .08, -BD / 2 - .09, dz), box_, .028, S)
        # the end loops of the lifting handle
        hoop(.16, .032, C, (x * (BW / 2 + .03), 0, BH * .66), box_, (0, TAU / 4, 0))
    # the latch
    box(.42, .05, .3, C, (0, -BD / 2 - .07, BH - .34), box_, .02)
    hoop(.07, .022, M["brass"], (0, -BD / 2 - .11, BH - .2), box_, UP)
    for x in (-.14, .14):
        rivet((x, -BD / 2 - .1, BH - .1), box_, .025, S)

    tools = []

    def tool(x, y, a):
        e = empty((x, y, .55), box_)
        e.rotation_euler.y = a
        tools.append((e, x, a))
        return e

    e = tool(-1.18, .12, -.14)   # hammer
    slab(rrect(.2, 1.65, .09, cy=.55), .18, W, parent=e, rot=UP, bevel=.06)
    for z in (.95, 1.02, 1.09):
        hoop(.11, .016, C, (0, 0, z), e)
    head = empty((0, 0, 1.56), e)
    box(.62, .36, .36, S, (-.02, 0, -.18), head, .07)
    r = lathe([(0, 0), (.19, 0), (.2, .03), (.2, .13), (.15, .15), (0, .15)], C, parent=head)
    r.location, r.rotation_euler = (.29, 0, 0), (0, TAU / 4, 0)
    slab([(0, .16), (-.34, .04), (-.5, -.2), (-.3, -.08), (0, -.14)], .2, S, (-.3, 0, 0), head, UP, .03)

    e = tool(-.4, -.1, -.04)     # wrench
    jaw = ring(.34, 24, 0, 1.6, -1.0, 1.1) + [(.14, 1.66), (0, 1.53), (-.14, 1.66)] + ring(.34, 24, 0, 1.6, TAU / 2 - 1.1, TAU / 2 + 1.0)
    slab([(-.12, -.2), (.12, -.2), (.11, 1.33)] + jaw + [(-.11, 1.33)], .14, C, parent=e, rot=UP, bevel=.04)
    slab(rrect(.07, .9, .035, cy=.62), .02, M["ink"], (0, -.075, 0), e, UP, .006)
    hoop(.075, .022, S, (0, -.08, 1.58), e, UP)

    e = tool(.36, .14, .1)       # saw
    teeth = [(-.2, .42)] + [p for i in range(12) for p in ((-.33 + .006 * i, .5 + i * .115), (-.2 + .005 * i, .55 + i * .115))] + [(-.1, 1.95), (.18, 1.93), (.3, .42)]
    slab(teeth, .06, S, parent=e, rot=UP, bevel=.008)
    slab(rrect(.56, .5, .2, cy=.2), .2, W, parent=e, rot=UP, bevel=.06, holes=[rrect(.26, .13, .065, cy=.18)])
    for x, z in ((-.17, .36), (.17, .36), (.0, .03)):
        rivet((x, -.11, z), e, .04)

    e = tool(1.15, -.14, .17)    # the screwdriver that is lit
    lathe([(0, -.3), (.05, -.3), (.075, -.2), (.075, .62), (0, .62)], S, parent=e)
    lathe([(0, .55), (.13, .55), (.15, .62), (.15, .74), (.11, .78), (0, .78)], C, parent=e)
    lit(lathe([(0, .74), (.14, .74), (.24, .9), (.29, 1.2), (.27, 1.5), (.3, 1.66), (.27, 1.84), (.17, 1.96), (0, 1.99)], M["ember-up"], parent=e, sharp=60))
    for i in range(6):
        a = i / 6 * TAU + .3
        tube([(.245 * math.cos(a), .245 * math.sin(a), .92), (.29 * math.cos(a), .29 * math.sin(a), 1.2), (.275 * math.cos(a), .275 * math.sin(a), 1.5)], .014, C, e)
    hoop(.285, .02, C, (0, 0, 1.64), e)
    scr = e
    spill = glow_light((1.4, -.75, 2.1), 26, .7)
    spill.rotation_euler = (math.radians(60), 0, 0)
    # small things on the table
    random.seed(3)
    for x, y, a in ((-2.3, -1.25, .5), (2.45, -.95, -.9), (1.75, -1.6, .2)):
        p = empty((x, y, .035))
        p.rotation_euler = (0, TAU / 4, a)
        lathe([(0, -.2), (.035, -.2), (.035, .14), (.085, .15), (.085, .19), (0, .2)], M["brass"], parent=p, n=32)
    for x, y in ((2.2, -1.5), (-1.9, -1.6)):
        puck(.14, .05, C, (x, y, 0), r_in=.07, bevel=.015)

    def up(t):
        cam(t)
        for i, (o, x, a) in enumerate(tools):
            b = .03 + i * .22
            k = move(t, b, b + .13) - move(t, b + .17, b + .30)
            o.location.z = .55 + .75 * k
            o.rotation_euler.y = a * (1 - k) + .1 * math.sin(k * TAU / 2) * (1 if i % 2 else -1)
        spill.data.energy = 22 + 30 * (move(t, .69, .82) - move(t, .86, .99))
    return done(up)


def f2():
    """Learning from examples: try a tray, no; try the next, no; then the one whose examples match."""
    cam = scene(2, pos=(.5, -9.6, 6.9), look=(0, -.32, .15), lens=66, fstop=.22, focus=(.4, -1.3, .2))
    I, C = M["ivory"], M["copper"]
    xs, trays = (-2.2, 0, 2.2), []
    random.seed(4)
    for i, x in enumerate(xs):
        p = empty((x, .62, 0))
        p.rotation_euler.z = (.09, 0, -.09)[i]
        slab(rrect(1.86, 1.66, .3), .1, M["slate"], (0, 0, .05), p, bevel=.025)
        outer = rrect(1.98, 1.78, .36)
        slab(outer, .3, I, (0, 0, .15), p, holes=[rrect(1.76, 1.56, .26)], bevel=.045)
        tube([(x_ * .945, y_ * .94, .305) for x_, y_ in outer], .022, C, p, True)
        # a little brass holder on the front with the tray's own shape in it
        box(.46, .08, .2, M["brass"], (0, -.91, .04), p, .02)
        g = slab(leaf(i), .02, M["ink"], (0, -.955, .14), p, UP, .004)
        g.scale = (.12,) * 3
        for j in range(3):
            o = empty((random.uniform(-.26, .26), random.uniform(-.14, .16), .17 + j * .085), p)
            o.rotation_euler = (random.uniform(-.1, .1), random.uniform(-.14, .14), (-.75, .05, .7)[j] + random.uniform(-.2, .2))
            o.scale = (.9,) * 3
            slab(leaf(i), .05, I if j != 1 else M["stone"], parent=o, bevel=.012)
            veins(i, C, o, .03)
        trays.append(p)
    lf = empty()
    lit(slab(leaf(2), .09, M["ember"], parent=lf, bevel=.025))
    veins(2, M["brass"], lf, .052)
    spill = glow_light((0, 0, .5), 14, .9, lf)
    home, hr = Vector((.55, -1.45, .09)), Vector((.06, 0, .32))
    lf.scale = (1.22,) * 3
    pts = [home, Vector((-2.2, .55, 1.35)), Vector((0, .55, 1.35)), Vector((2.2, .5, .62)), home]
    rots = [hr, Vector((.5, .1, -.1)), Vector((.5, -.1, .1)), Vector((.12, .06, -.25)), hr]
    times = [(.06, .2), (.32, .44), (.55, .68), (.86, .98)]
    hs = [1.0, .5, .9, .9]

    def up(t):
        cam(t)
        i = sum(t >= a for a, _ in times) - 1
        if i < 0:
            lf.location, lf.rotation_euler = home, hr
        else:
            k = move(t, *times[i])
            lf.location = hop(pts[i], pts[i + 1], k, hs[i])
            lf.rotation_euler = mix(rots[i], rots[i + 1], k)
        for i, (a, b) in enumerate(((.2, .33), (.44, .56))):  # the wrong trays say no
            s = seg(t, a, b)
            trays[i].location.x = xs[i] + .1 * math.sin(s * TAU * 2.5) * math.sin(s * TAU / 2)
        s = seg(t, .66, .8)
        trays[2].location.z = .12 * math.sin(s * TAU / 2)
    return done(up)


def f3():
    """One token at a time: likely options rise, one is picked and joins the row, and it starts again."""
    cam = scene(3, pos=(5.6, -8.4, 3.9), look=(.75, .1, .75), lens=68, fstop=.2, focus=(1.95, -.45, .6), drift=(.3, .08))
    I, C = M["ivory"], M["copper"]
    S, G = .92, 1.12
    X = lambda i: 1.95 - G * i  # i = 0 is the newest
    for y in (-.3, .3):
        r_ = rod(C, .055)
        span(r_, (-14, y, .09), (3.0, y, .09))
        ball(C, .085, (3.0, y, .09))
    for k in range(30):
        box(.2, 1.02, .07, M["walnut"], (2.55 - k * .56, 0, 0), bevel=.015)

    def token(m, i, face):
        e = empty((X(i), 0, .14))
        o = box(S, S, S, m, parent=e, bevel=.13)
        random.seed(20 + i)
        # two strokes on the face, like a word seen from far off, and a copper pin on top
        w1 = random.uniform(.34, .58)
        marks = [slab(rrect(w, .075, .035), .02, face, (-.29 + w / 2, -S / 2 - .006, z), e, UP, .004) for w, z in ((w1, .55), (w1 * random.uniform(.45, .8), .36))]
        marks.append(puck(.085, .05, C, (0, 0, S - .004), e, .015))
        return e, o

    row = [token(I, i, M["ink"]) for i in range(1, 11)]
    new, no = token(M["hot"], 0, M["ink"])
    lit(no)
    pick, po = token(M["hot"], 0, M["ink"])
    lit(po)
    fresh, fo = token(I, 0, M["ink"])
    hts, bars = (.62, 1.75, 1.0, .34), []
    for i, h in enumerate(hts):
        e = empty((.35 + i * .82, 2.0, -2.45))
        box(.56, .32, 2.3, M["frost"], parent=e, bevel=.08)
        puck(.14, .07, C, (0, 0, 2.29), e, .02)
        bars.append(e)
    spill = glow_light((0, 0, 0), 30, .9)

    def tree(o, hide):
        o.hide_render = hide
        for c in o.children_recursive:
            c.hide_render = hide

    def up(t):
        cam(t)
        s = move(t, .06, .24)
        for i, (e, _) in enumerate(row):
            e.location.x = X(i + 1) - G * s
        w = move(t, .06, .24)
        new.location = (X(0) - G * s, 0, .14 + S * w)
        new.scale = (1, 1, max(.001, 1 - w))
        fresh.location = (X(0) - G * s, 0, .14)
        fresh.scale = (.999, .999, max(.001, w))
        tree(new, w > .995)
        tree(fresh, w < .005)
        top = 0
        for i, (b, h) in enumerate(zip(bars, hts)):
            k = back(seg(t, .26 + i * .03, .46 + i * .03)) - move(t, .82, .96)
            b.location.z = -2.45 + h * max(0, k)
            if i == 1:
                top = b.location.z + 2.36
        a, b = Vector((.35 + .82, 2.0, max(0, top))), Vector((X(0), 0, .14))
        k = move(t, .6, .78)
        p = hop(a, b, k, .75)
        g = back(seg(t, .3, .44))
        pick.location = p
        pick.rotation_euler.z = k * TAU / 4 if k < 1 else 0
        pick.scale = (max(.001, g * mix(.66, 1, k)),) * 3
        tree(pick, t < .3)
        # the light follows whichever orange cube there is
        if t < .3:
            spill.location = (new.location.x + .2, -.9, 1.1)
            spill.data.energy = 26 * (1 - w)
        else:
            spill.location = (p.x + .2, p.y - .9, p.z + 1.0)
            spill.data.energy = 26 * clamp(g)
    return done(up)


def f4():
    """Strong where there is support (lots of examples), weak where there is none."""
    cam = scene(4, pos=(-3.9, -13.4, 4.5), look=(.42, 0, 1.3), lens=62, fstop=.26, focus=(-1.4, -.4, 1.5), drift=(.4, .1))
    I, C = M["ivory"], M["copper"]
    H = 1.35
    posts = [-3.3, -2.55, -1.8, -1.05, -.3]
    for x in posts + [3.4]:
        box(.44, 1.2, .1, M["slate"], (x, 0, 0), bevel=.025)
        box(.28, .96, H - .2, I, (x, 0, .08), bevel=.05)
        box(.36, 1.06, .08, C, (x, 0, H - .14), bevel=.02)
    box(.9, 1.22, H - .06, I, (3.72, 0, 0), bevel=.07)
    box(1.0, 1.32, .09, C, (3.72, 0, H - .08), bevel=.025)
    x0, x1, N = -3.62, 3.3, 30
    planks = [box((x1 - x0) / N - .035, .96, .09, M["walnut"], (0, 0, 0), bevel=.022) for _ in range(N)]
    a0, a1 = -.3, 3.3
    xs = [x0 + (x1 - x0) * i / 60 for i in range(61)]
    rails = [tube([(x, y, H + .5) for x in xs], .042, C)[1] for y in (-.52, .52)]
    under = [tube([(x, y, H - .02) for x in xs], .035, C)[1] for y in (-.46, .46)]
    stays = [(x0 + (x1 - x0) * i / 9, rod(C, .02), rod(C, .02), ball(C, .042), ball(C, .042)) for i in range(10)]
    # the goal: a flag of lit glass on a copper mast
    span(rod(C, .045), (3.8, 0, H), (3.8, 0, H + 1.75))
    ball(M["brass"], .09, (3.8, 0, H + 1.78))
    flag = [(i / 16, .0) for i in range(17)]
    fm = mesh([(0, 0, 0)] * 34, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(16)], thick=.04, mat=M["ember-up"], smooth=True)
    lit(fm, .85)
    B = .48
    b = ball(M["hot"], B)
    lit(b)
    spill = glow_light((0, 0, 0), 24, .7)

    def z(x, bx, w):
        if x <= a0:
            return H
        u = clamp((x - a0) / (a1 - a0))
        base = .14 * 4 * u * (1 - u)
        ub = clamp((bx - a0) / (a1 - a0), .001, .999)
        tri = u / ub if u < ub else (1 - u) / (1 - ub)
        return H - base - w * max(0, tri) ** 1.25

    def up(t):
        cam(t)
        go = move(t, .04, .3)
        far = move(t, .3, .5)
        ret = move(t, .68, .96)
        wob = math.sin(seg(t, .48, .68) * TAU * 2) * .07 * (1 - seg(t, .48, .68))
        x = mix(mix(-2.9, -.2, go), 1.25, far) + wob
        x = mix(x, -2.9, ret)
        w = 1.0 * clamp((x - a0) / 1.5) ** 1.2
        zz = lambda xx: z(xx, max(x, a0 + .01), w)
        for i, p in enumerate(planks):
            xx = x0 + (x1 - x0) * (i + .5) / N
            p.location = (xx, 0, zz(xx) - .09)
            p.rotation_euler.y = -math.atan2(zz(xx + .1) - zz(xx - .1), .2)
        for put, y in zip(rails, (-.52, .52)):
            put([(xx, y, zz(xx) + .5) for xx in xs])
        for put, y in zip(under, (-.46, .46)):
            put([(xx, y, zz(xx) - .12) for xx in xs])
        for xx, a, c, ta, tc in stays:
            for r_, top, y in ((a, ta, -.52), (c, tc, .52)):
                span(r_, (xx, y, zz(xx) - .12), (xx, y, zz(xx) + .5))
                top.location = (xx, y, zz(xx) + .5)
        for i, (u, _) in enumerate(flag):
            wave = .09 * math.sin(u * 7 - t * TAU * 3) * u
            fm.data.vertices[2 * i].co = (3.84 + u * 1.05, wave, H + 1.68 - u * .32)
            fm.data.vertices[2 * i + 1].co = (3.84 + u * 1.05, wave, H + .92 + u * .06)
        fm.data.update()
        b.location = (x, 0, zz(x) + B)
        b.rotation_euler.y = (x + 2.9) / B
        spill.location = (x, -.7, zz(x) + 1.15)
        spill.rotation_euler = (math.radians(35), 0, 0)
    return done(up)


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
    cam = scene(5, pos=(1.7, -7.6, 7.4), look=(.04, -.1, .1), lens=70, fstop=.22, focus=(.4, -.8, .35), drift=(.3, .08))
    C, B = M["copper"], M["brass"]
    s, p = 1.55, empty((0, 0, .15))
    p.rotation_euler.z = .26
    # the frame they belong in
    slab(rrect(3.62, 3.62, .26), .34, M["walnut"], (0, 0, -.0), p, holes=[rrect(3.22, 3.22, .06)], bevel=.05)
    tube([(x, y, .175) for x, y in rrect(3.3, 3.3, .1)], .026, C, p, True)
    for x in (-1, 1):
        for y in (-1, 1):
            puck(.075, .05, B, (x * 1.66, y * 1.66, .16), p, .015)
    slab(rrect(3.22, 3.22, .04), .04, M["slate"], (0, 0, -.13), p, bevel=.008)
    spec = [((-1, 1), (1, 0, 0, -1), "ivory"), ((1, 1), (0, 0, -1, 1), "stone"), ((-1, -1), (-1, 1, 0, 0), "ivory"), ((1, -1), (0, -1, 1, 0), "hot-flat")]
    P = []
    for i, ((x, y), tb, hue) in enumerate(spec):
        e = empty((x * s / 2, y * s / 2, .02), p)
        o = slab(jig(tb, s - .012), .26, M[hue], parent=e, bevel=.04)
        if hue == "hot-flat":
            lit(o)
        # one mark each: who, where, what, how it should look
        ink = C if hue != "hot-flat" else M["ink"]
        z = .14
        if i == 0:
            hoop(.11, .024, ink, (-.05, .12, z), e)
            tube([(.23 * math.cos(a) - .05, .2 * math.sin(a) - .25, z) for a in [j / 16 * TAU / 2 for j in range(17)]], .024, ink, e)
        elif i == 1:
            for r in (.08, .18, .28):
                tube([(r * math.cos(a) + .02, r * math.sin(a) - .12, z) for a in [TAU / 8 + j / 16 * TAU / 4 for j in range(17)]], .022, ink, e)
            ball(ink, .035, (.02, -.12, z), e)
        elif i == 2:
            tube([(-.24, .0, z), (-.08, -.17, z), (.22, .19, z)], .032, ink, e)
        else:
            for j, w in enumerate((.42, .42, .26)):
                tube([(-.21, .16 - j * .15, z), (-.21 + w, .16 - j * .15, z)], .024, ink, e)
        P.append((e, Vector((x * s / 2, y * s / 2, .02)), Vector((x, y, 0))))
    spill = glow_light((.9, -1.2, 1.1), 16, .8)

    def up(t):
        cam(t)
        for i, (o, h, d) in enumerate(P):
            k = move(t, .06, .26) - move(t, .4 + i * .12, .54 + i * .12)
            o.location = h + d * (.34 * k) + Vector((0, 0, (.34 + .07 * i) * math.sin(k * TAU / 4)))
            o.rotation_euler = (.16 * k * d.y, -.16 * k * d.x, (.34, -.28, -.4, .3)[i] * k)
        # once the fourth is home the whole request lights up
        spill.data.energy = 16 + 34 * (move(t, .9, .95) - move(t, .95, 1.0))
    return done(up)


def crumple(r, loc, seed, m):
    """A screwed-up sheet: sharp creases and flat facets."""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=r, location=loc)
    o = bpy.context.object
    off = Vector((seed * 3.1, seed * 1.7, seed))
    for v in o.data.vertices:
        d = v.co.normalized()
        a = noise.voronoi(d * 1.7 + off)[0]
        b = noise.voronoi(d * 4.1 + off)[0]
        v.co = d * r * (.66 + .42 * (a[1] - a[0]) + .16 * (b[1] - b[0]) + .12 * noise.noise(d * 1.2 + off))
    o.data.materials.append(m)
    return o


def t2():
    """Drafts, then the one that flies: the sheet is folded again, a bit better each step."""
    cam = scene(6, pos=(-2.9, -8.6, 5.0), look=(.02, .1, .45), lens=66, fstop=.3, focus=(.55, -.45, .35))
    paper_, C = M["paper"], M["copper"]
    crumple(.56, (-2.0, .5, .42), 1, paper_)
    crumple(.42, (-1.25, 1.55, .31), 2, paper_)
    crumple(.3, (-2.15, 1.75, .22), 3, paper_)
    # the pencil the drafts were written with
    e = empty((-1.35, -1.25, .085))
    e.rotation_euler = (0, TAU / 4, -.42)
    lathe([(0, -.95), (.08, -.95), (.085, -.92), (.085, .55), (0, .55)], M["brass"], parent=e, n=6, smooth=False)
    lathe([(0, .55), (.084, .55), (.022, .86), (0, .86)], M["walnut"], parent=e, n=6, smooth=False)
    lathe([(0, .84), (.026, .84), (0, .97)], M["ink"], parent=e, n=24)
    lathe([(0, -1.12), (.075, -1.11), (.09, -1.06), (.09, -.95), (0, -.95)], C, parent=e, n=32)
    m = hot("plane", (1, 1, 0), k=.9, cold="#b9480f", colors=("#ff8a26", "#f25204", "#9c3202"), rough=.7)
    W, L, c = 1.15, 1.6, .3
    flap_line = lambda x: L - x
    polys = [([(0, -L), (c, -L), (c, flap_line(c)), (0, L)], False, False),
             ([(c, -L), (W, -L), (W, flap_line(W)), (c, flap_line(c))], False, True)]
    mm = lambda x, y: (L - y, L - x)
    polys.append(([mm(*q) for q in [(0, L), (c, L - c), (c, L - W), (0, L - W)]], True, False))
    polys.append(([mm(*q) for q in [(c, L - c), (W, L - W), (c, L - W)]], True, True))
    obs = []
    piv = empty()
    for sgn in (-1, 1):
        for pts, flap, wing in polys:
            f = tuple(range(len(pts))) if sgn > 0 else tuple(reversed(range(len(pts))))
            o = mesh([(x * sgn, y, 0) for x, y in pts], [f], thick=.03, parent=piv, mat=m, bevel=.008)
            obs.append((lit(o, (1.0 if flap else .82) if wing else (.48 if flap else .32)), pts, flap, wing, sgn))
    spill = glow_light((0, 0, .7), 20, 1.1, piv)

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

    rest = (Vector((.8, -.15, .95)), Vector((-.06, .42, -.98)))

    def up(t):
        cam(t)
        fly = seg(t, .1, .32)
        piv.scale = (1.06,) * 3
        if t < .33:
            fold(1, 1, 1)
            k = fly * fly
            piv.location = rest[0] + Vector((6.4 * k, 5.2 * k, 3.4 * k + .5 * math.sin(min(1, fly * 2) * TAU / 4)))
            piv.rotation_euler = Vector((rest[1].x + .42 * math.sin(fly * TAU / 4), rest[1].y - .9 * k, rest[1].z))
        else:
            k = move(t, .33, .46)
            fold(move(t, .46, .62), move(t, .64, .78), move(t, .8, .92))
            piv.location = mix(Vector((-1.2, -5.6, .5)), rest[0], k)
            piv.location.z = mix(.1, rest[0].z, move(t, .64, .8)) + .5 * (1 - k)
            lift = move(t, .9, 1.0)
            piv.rotation_euler = (rest[1].x * lift, rest[1].y * lift, mix(.6, rest[1].z, k))
            piv.location.z = mix(piv.location.z, rest[0].z, lift)
    return done(up)


def t3():
    """Check each claim: most hold up, and one turns out to be invented."""
    cam = scene(7, pos=(.8, -8.6, 7.4), look=(.05, .0, .2), lens=66, fstop=.32, focus=(0, .1, 1.0), drift=(.3, .08))
    C, B = M["copper"], M["brass"]
    cards = []
    for i, (x, r) in enumerate(((-2.15, .11), (0, 0), (2.15, -.11))):
        p = empty((x, .35, .08))
        p.rotation_euler.z = r
        o = slab(rrect(1.68, 2.3, .09), .075, M["ember"] if i == 1 else M["paper"], parent=p, bevel=.012)
        lit(o, .9)
        ink = M["ink"]
        random.seed(30 + i)
        slab(rrect(.78, .15, .03), .012, ink, (-.25, .86, .042), p, bevel=.003)
        for j in range(7):
            x_ = -.64
            end = .66 if j not in (3, 6) else random.uniform(-.1, .3)
            while x_ < end - .08:
                w = min(random.uniform(.12, .36), end - x_)
                slab(rrect(w, .062, .025), .01, ink if i == 1 else M["ash"], (x_ + w / 2, .55 - j * .22, .042), p, bevel=.002)
                x_ += w + .055
        if i == 1:   # the back of the middle page: a ring where the source should be
            hoop(.42, .045, C, (0, 0, -.045), p)
        clip = [(.1, -.02), (.1, .3), (-.08, .3), (-.08, -.12), (.04, -.12), (.04, .2), (-.02, .2), (-.02, -.02)]
        tube([(x__ + .46, y__ + .92, .062) for x__, y__ in clip], .014, C, p)
        cards.append(p)
    tabs = [slab(rrect(.5, .62, .08), .05, B, (x, 1.1, .03), bevel=.012) for x in (-2.0, 2.0)]
    g = empty()
    lathe([(.7, -.06), (.74, -.1), (.84, -.1), (.9, -.05), (.9, .05), (.84, .1), (.74, .1), (.7, .06), (.7, -.06)], C, parent=g)
    hoop(.87, .018, B, (0, 0, .085), g)
    lens = ball(M["glass"], .72, parent=g)
    lens.scale = (1, 1, .06)
    h = empty((0, 0, 0), g)
    h.location, h.rotation_euler = (.62, -.73, 0), (0, 0, .7)
    part = lathe([(0, 0), (.1, 0), (.11, -.06), (.11, -.2), (0, -.2)], B, parent=h, n=40)
    part.rotation_euler, part.location = (-TAU / 4, 0, 0), (0, 0, 0)
    part = lathe([(0, .2), (.11, .2), (.15, .5), (.16, .95), (.14, 1.3), (.09, 1.4), (0, 1.42)], M["walnut"], parent=h, n=40)
    part.rotation_euler = (TAU / 4, 0, 0)
    for k_ in (.34, 1.22):
        hoop(.155, .022, C, (0, -k_, 0), h, (TAU / 4, 0, 0))
    spill = glow_light((0, -1.1, 1.0), 14, .8)

    def up(t):
        cam(t)
        A_, B_, C_ = Vector((0, .2, 1.05)), Vector((2.1, .4, .95)), Vector((-2.1, .4, .95))
        k1, k2, k3 = move(t, .08, .22), move(t, .4, .58), move(t, .76, .9)
        q = mix(A_, B_, k1)
        q = mix(q, C_, k2)
        q = mix(q, A_, k3)
        g.location = q + Vector((0, 0, .1 * math.sin(t * TAU)))
        g.rotation_euler = (.14, .1 * math.sin(t * TAU), .06 * math.sin(t * TAU))
        # the orange page turns over once the lens has gone: white face, the ring where a source should be
        f = move(t, .18, .34) - move(t, .84, .98)
        cards[1].rotation_euler.y = f * TAU / 2
        cards[1].location.z = .08 + .95 * math.sin(f * TAU / 2)
        tabs[1].location.y = 1.1 + .78 * (back(seg(t, .24, .34)) - move(t, .9, .99))
        tabs[0].location.y = 1.1 + .78 * (back(seg(t, .6, .7)) - move(t, .9, .99))
    return done(up)


def t4():
    """A hint fills in the next step. The climbing is still yours."""
    cam = scene(8, pos=(-3.2, -11.6, 4.8), look=(-.25, -.1, 1.7), lens=57, fstop=.36, focus=(-1.2, -.8, 1.0), drift=(.36, .1))
    I, C, B_ = M["ivory"], M["copper"], M["brass"]
    n, W, R = 6, .95, .42

    def stair(x, h, m, parent=None):
        box(W - .04, 1.5, h, m, (x, 0, 0), parent, .045)
        box(W - .02, .09, .06, C, (x, -.735, h - .045), parent, .02)
        puck(.05, .03, B_, (x - .3, -.77, h - .13), parent, .01) if False else None

    for i in range(n):
        if i != 3:
            stair(-2.5 + i * W, R * (i + 1), I if i % 2 == 0 else M["stone"])
    top = R * n
    span(rod(B_, .04), (2.6, .4, top), (2.6, .4, top + 1.45))
    ball(B_, .085, (2.6, .4, top + 1.48))
    fm = mesh([(0, 0, 0)] * 26, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(12)], thick=.03, mat=B_, smooth=True)
    step = empty()
    box(W - .06, 1.46, R, B_, parent=step, bevel=.05)
    for x in (-.3, .3):
        for y in (-.5, .5):
            puck(.07, .035, C, (x, y, R - .004), step, .012)
    sx = -2.5 + 3 * W
    B = .34
    b = ball(M["hot"], B)
    lit(b)
    spill = glow_light((0, 0, 0), 22, .7)
    P = [Vector((-3.7, -.3, B))] + [Vector((-2.5 + i * W, -.2, R * (i + 1) + B)) for i in range(n)]
    hops = [(.05, .13), (.14, .22), (.23, .31), (.5, .58), (.59, .67), (.68, .76)]

    def up(t):
        cam(t)
        k = move(t, .36, .48) - move(t, .84, .97)
        step.location = (sx, mix(-2.1, 0, k), mix(0, R * 3, move(t, .36, .42) - move(t, .9, .97)))
        step.rotation_euler.z = .2 * (1 - k)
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
        b.rotation_euler.y = (p.x + 3.7) / B
        spill.location = (p.x - .2, p.y - .8, p.z + .7)
        spill.rotation_euler = (math.radians(45), 0, 0)
        for j in range(13):
            u = j / 12
            wave = .07 * math.sin(u * 7 - t * TAU * 3) * u
            fm.data.vertices[2 * j].co = (2.57 - u * .85, .4 + wave, top + 1.4 - u * .24)
            fm.data.vertices[2 * j + 1].co = (2.57 - u * .85, .4 + wave, top + .86 + u * .24)
        fm.data.update()
    return done(up)


def chain(a, b, m, links=15):
    """Small links between two points; returns a function that moves the ends."""
    ls = [hoop(.045, .012, m, n=16) for _ in range(links)]

    def lay(a, b):
        v = b - a
        q = v.to_track_quat("X", "Z")
        for i, o in enumerate(ls):
            o.location = a + v * ((i + .5) / links)
            e = q.to_euler()
            o.rotation_euler = (q @ Matrix.Rotation(TAU / 4 * (i % 2) + .3, 3, "X").to_quaternion()).to_euler()
            o.scale = (max(1.0, v.length / links / .075), 1, 1)
    lay(a, b)
    return lay


def e1():
    """A level balance: help on one side, your own thinking on the other."""
    cam = scene(9, pos=(-2.2, -12.6, 4.2), look=(0, 0, 1.9), lens=66, fstop=.34, focus=(1.6, -.7, 1.8), drift=(.4, .1))
    I, C, Br = M["ivory"], M["copper"], M["brass"]
    H = 3.3
    puck(1.05, .22, M["walnut"], (0, 0, 0), bevel=.06)
    hoop(1.0, .025, C, (0, 0, .225))
    lathe([(0, .2), (.62, .2), (.64, .26), (.42, .36), (.24, .46), (.17, .6), (.2, .66), (.14, .74), (.1, 1.5), (.085, H - .34), (.15, H - .26), (.15, H - .18), (.09, H - .1), (.09, H + .22), (0, H + .24)], C)
    lathe([(0, H + .2), (.05, H + .22), (.12, H + .34), (.1, H + .46), (0, H + .56)], Br)
    for z in (1.05, 2.2):
        hoop(.125, .025, Br, (0, 0, z))
    beam = empty((0, -.2, H))
    prof = [(-2.42, -.05), (-2.42, .08), (-1.2, .12), (-.35, .18), (0, .26), (.35, .18), (1.2, .12), (2.42, .08), (2.42, -.05), (1.2, -.08), (.35, -.12), (0, -.16), (-.35, -.12), (-1.2, -.08)]
    slab(prof, .13, Br, parent=beam, rot=UP, bevel=.03)
    for i in range(-10, 11):
        if abs(i) > 1:
            box(.014, .012, .05 if i % 5 else .09, M["ink"], (i * .2, -.072, -.02), beam, .002)
    lit(puck(.19, .12, M["hot"], parent=beam)).rotation_euler = UP
    beam.children[-1].location = (0, -.07, .03)
    hoop(.21, .024, C, (0, -.2, .03), beam, UP)
    for s in (-1, 1):
        hoop(.09, .022, C, (s * 2.33, 0, -.04), beam, UP)
    pans = []
    for s in (-1, 1):
        p = empty()
        lathe([(0, -1.93), (.5, -1.9), (.78, -1.76), (.92, -1.56), (.9, -1.52), (.84, -1.55), (.72, -1.7), (.48, -1.82), (0, -1.85)], I, parent=p)
        hoop(.91, .03, C, (0, 0, -1.54), p)
        chains = []
        for a in (-TAU / 4, TAU / 12, TAU * 5 / 12):
            off = Vector((.88 * math.cos(a), .88 * math.sin(a), -1.54))
            chains.append((chain(Vector((0, 0, 0)) + Vector((s * 2.33, -.2, H - .1)), Vector((s * 2.33, -.2, H)) + off, C), off))
        d = empty((0, 0, -1.16), p)
        o = lathe([(0, -.12), (.56, -.12), (.62, -.06), (.62, .06), (.56, .12), (0, .12)], I if s < 0 else M["ember-up"], parent=d)
        o.rotation_euler = UP
        o.location.z = -.02
        if s > 0:
            lit(o)
        for r in (.46, .5):
            hoop(r, .012, C if s < 0 else Br, (0, -.125, -.02), d, UP)
        pans.append((p, s, d, chains))
    spill = glow_light((2.3, -.7, 2.4), 20, .8)
    spill.rotation_euler = (math.radians(45), 0, 0)

    def up(t):
        cam(t)
        out = move(t, .08, .24) - move(t, .5, .66)
        tip = .17 * (1 - math.exp(-7 * seg(t, .16, .5)) * math.cos(seg(t, .16, .5) * TAU * 1.6)) if t < .6 else 0
        if t >= .6:
            u = seg(t, .6, 1)
            tip = .17 * math.exp(-5.5 * u) * math.cos(u * TAU * 2) * (1 - ease(u))
        beam.rotation_euler.y = tip
        for p, s, d, chains in pans:
            v = Matrix.Rotation(tip, 3, "Y") @ Vector((s * 2.33, 0, 0))
            p.location = beam.location + v
            for lay, off in chains:
                lay(p.location + Vector((0, 0, -.12)), p.location + off)
            if s < 0:
                d.location.z = -1.16 + 1.0 * out
                d.location.y = -.9 * out
    return done(up)


def e2():
    """Tool, maker, date, prompt: four lines on the page, then a clean page for the next one."""
    cam = scene(10, pos=(.2, -8.6, 7.2), look=(.15, -.15, .2), lens=63, fstop=.32, focus=(.9, -.6, .5), drift=(.3, .08))
    C, Br, pap = M["copper"], M["brass"], M["paper"]
    W, D = 2.35, 3.1
    p = empty((0, 0, .08))
    p.rotation_euler.z = -.12
    slab(rrect(2 * W + .34, D + .32, .14), .12, M["leather"], parent=p, bevel=.035)
    for x in (-1, 1):
        for y in (-1, 1):
            cx, cy = x * (W + .17), y * (D / 2 + .16)
            slab([(cx, cy), (cx - x * .42, cy), (cx, cy - y * .42)], .03, Br, (0, 0, .07), p, bevel=.008)
            rivet((cx - x * .11, cy - y * .11, .09), p, .028, C)
    N = 30

    def flat(u, s):
        return Vector((s * u * W, 0, .34 * math.exp(-u * 5.5) * (1 - math.exp(-u * 40)) + .2 - .06 * u))

    for s in (-1, 1):
        for lift in range(6):
            vs = [tuple(flat(i / N, s) + Vector((s * -.012 * lift, y * (1 - .003 * lift), -.02 * lift))) for i in range(N + 1) for y in (-D / 2, D / 2)]
            mesh(vs, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(N)], thick=.012, parent=p, smooth=True, mat=pap)

    def page(u, k):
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
        return mix(mix(a, b, 0 if k < .5 else 1), c, e) + Vector((0, 0, .025))

    def strip(u0, u1, v0, v1, m_, lift, m):
        o = mesh([(0, 0, 0)] * (2 * (m + 1)), [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(m)], thick=.012, parent=p, smooth=True, mat=m_)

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
    pg = strip(0, 1, -D / 2, D / 2, pap, 0, N)
    ribbon = slab([(-.11, .45), (.11, .45), (.11, -.62), (0, -.47), (-.11, -.62)], .035, Br, (-.02, -D / 2 - .06, .17), p, bevel=.008)
    # four lines, each a row of words; the last one is the lit one
    random.seed(12)
    lines = []
    for i, end in enumerate((.66, .9, .55, .92)):
        u, words = .14, []
        y = 1.05 - i * .68
        while u < end - .05:
            w = min(random.uniform(.09, .2), end - u)
            o, pose = strip(u, u + w, y - (.13 if i == 3 else .075), y + (.13 if i == 3 else .075), M["ember"] if i == 3 else M["ink"], .02, 6)
            if i == 3:
                lit(o)
            words.append((o, pose))
            u += w + .03
        lines.append(words)
    # a short heading on the left page
    for j, (a, b) in enumerate(((.3, .72), (.45, .66))):
        o, pose = strip(a, b, 1.2 - j * .3 - .05, 1.2 - j * .3 + .05, M["ash"], .02, 8)
        pose(1)
    spill = glow_light((1.3, -1.9, 1.4), 16, .9)
    spill.rotation_euler = (math.radians(25), 0, 0)
    # a brass pen beside the book
    e = empty((2.85, -.2, .08))
    e.rotation_euler = (TAU / 4, 0, .14)
    lathe([(0, -1.2), (.02, -1.18), (.075, -.95), (.085, .9), (.06, .98), (0, 1.0)], Br, parent=e, n=32)
    hoop(.088, .018, C, (0, 0, -.55), e)
    hoop(.088, .018, C, (0, 0, .55), e)

    def up(t):
        cam(t)
        k = move(t, .12, .46)
        pg[1](k)
        turned = t > .47
        if turned:
            pg[1](1)
        for i, words in enumerate(lines):
            for o, pose in words:
                if not turned:
                    o.hide_render = False
                    pose(k)
                else:
                    b = .52 + i * .1
                    q = seg(t, b, b + .12)
                    o.hide_render = q <= 0
                    pose(0, 2.2 * (1 - ease(q)) if q < 1 else 0)
        spill.data.energy = 16 if not turned else 16 * seg(t, .84, .94)
    return done(up)


def e3():
    """A door made for one shape. The fix is to test with the others, then change the door."""
    cam = scene(11, pos=(-3.6, -12.0, 4.9), look=(-.05, -.35, 1.2), lens=66, fstop=.34, focus=(-1.2, -1.5, .8), drift=(.38, .1))
    C, Br = M["copper"], M["brass"]
    H = 2.75
    slab([(-3.1, 0), (3.1, 0), (3.1, H), (-3.1, H)], .26, M["slate"], (0, .5, 0), rot=UP, holes=[ring(.72, 72, -1.35, .92), [(.7, .1), (2.1, .1), (2.1, 1.5), (.7, 1.5)]], bevel=.04)
    y = .36
    tube([(-3.08, y, H - .02), (3.08, y, H - .02)], .045, C)
    for x in (-3.1, 3.1):
        span(rod(C, .06), (x, .5, 0), (x, .5, H + .08))
        ball(Br, .1, (x, .5, H + .12))
        puck(.2, .08, C, (x, .5, 0))
    hoop(.75, .04, C, (-1.35, y, .92), rot=UP)
    tube([(.66, y, .1), (.66, y, 1.54), (2.14, y, 1.54), (2.14, y, .1)], .035, C)
    for i in range(12):
        a = i / 12 * TAU
        rivet((-1.35 + .88 * math.cos(a), .37, .92 + .88 * math.sin(a)), r=.03, m=Br)
    door = empty()
    box(1.36, .09, 1.38, M["frost"], (0, 0, -.69), door, .03)
    hoop(.11, .025, Br, (0, -.08, -.42), door, UP)
    span(rod(C, .022), (.66, .3, .1), (.66, .3, 2.72))
    span(rod(C, .022), (2.14, .3, .1), (2.14, .3, 2.72))
    b = ball(M["hot"], .6)
    lit(b)
    c = empty()
    box(1.08, 1.08, 1.08, M["stone"], parent=c, bevel=.09)
    spill = glow_light((0, 0, 0), 26, .9)
    for x, y_ in ((-2.7, -1.4), (2.9, -.9)):
        puck(.16, .06, C, (x, y_, 0), r_in=.08, bevel=.02)

    def up(t):
        cam(t)
        door.location = (1.4, .36, .8 + 1.72 * (move(t, .5, .62) - move(t, .84, .95)))

        def lane(o, x, a, z, y0):
            y = y0
            if t > a:
                y = mix(y0, 3.4, ease(seg(t, a, a + .26)))
            if t > a + .27 and t > .8:
                y = mix(-7.5, y0, 1 - (1 - seg(t, .8, .99)) ** 3)
            elif t > a + .27:
                y = 30
            o.location = (x, y, z)
            return y
        y = lane(b, -1.35, .06, .62, -1.55)
        b.rotation_euler.x = -(y + 1.55) / .6 if y < 20 else 0
        spill.location = (-1.6, min(y, 8) - .6, 1.6)
        spill.rotation_euler = (math.radians(35), 0, 0)
        bump = seg(t, .3, .48)
        if t < .5:
            s = math.sin(clamp(bump * 1.6) * TAU / 2)
            c.location = (1.4, -1.45 + 1.1 * (s if bump < .3125 else max(0, s)), .0)
        else:
            lane(c, 1.4, .6, .0, -1.45)
            if t < .6:
                c.location = (1.4, -1.45, .0)
    return done(up)


def e4():
    """Close the shutters: what is private stays inside."""
    cam = scene(12, pos=(-4.3, -11.2, 3.9), look=(.05, -.2, 1.55), lens=68, fstop=.34, focus=(-.7, -1.6, 1.2), drift=(.36, .1))
    I, C, Br, W_ = M["ivory"], M["copper"], M["brass"], M["walnut"]
    h = empty()
    h.rotation_euler.z = .1
    W, D, H, R = 3.0, 2.2, 2.0, 3.25
    wins = [(-.92, 1.28), (.92, 1.28)]
    ww, wh = .68, .8
    front = [(-W / 2, 0), (W / 2, 0), (W / 2, H), (0, R), (-W / 2, H)]
    key = ring(.19, 30, 0, .92, -TAU / 4 + .42, TAU * .75 - .42) + [(-.15, .42), (.15, .42)]
    slab(front, .14, I, (0, -D / 2, 0), h, UP, .025, [rrect(ww, wh, .06, cx=x, cy=z) for x, z in wins] + [key])
    slab(front, .14, I, (0, D / 2, 0), h, UP, .025)
    for s in (-1, 1):
        box(.14, D, H, I, (s * (W / 2 - .07), 0, 0), h, .03)
        a = math.atan2(R - H, W / 2)
        L = math.hypot(W / 2, R - H) + .36
        e = empty((s * (W / 4 + .09), 0, (R + H) / 2 + .04), h)
        e.rotation_euler.y = s * a
        box(L, D + .44, .09, M["slate"], (0, 0, -.045), e, .025)
        for j in range(8):
            y_ = -(D + .3) / 2 + j * (D + .3) / 7
            tube([(-L / 2, y_, .06), (L / 2, y_, .06)], .022, C, e)
        tube([(s * L / 2, -(D + .44) / 2, .0), (s * L / 2, (D + .44) / 2, .0)], .045, C, e)
    r_ = rod(C, .065, h)
    span(r_, (0, -(D + .5) / 2, R + .12), (0, (D + .5) / 2, R + .12))
    box(.3, .3, .9, M["stone"], (.8, .45, 2.35), h, .04)
    box(.38, .38, .08, C, (.8, .45, 3.2), h, .02)
    box(W + .5, D + .5, .1, M["slate"], (0, 0, -.06), h, .03)
    box(.7, .34, .11, M["stone"], (0, -D / 2 - .28, .02), h, .03)
    inside = hot("inside", (1, 0, 1), k=1.15, colors=("#ffdfae", "#ffab4e", "#e8741f"))
    lit(box(W - .34, .05, H - .1, inside, (0, -.5, .06), h, 0))
    tube([(x, -D / 2 - .09, z) for x, z in key], .022, Br, h, True)
    sh = []
    for x, z in wins:
        tube([(x_, -D / 2 - .09, z_) for x_, z_ in rrect(ww + .05, wh + .05, .08, cx=x, cy=z)], .03, C, h, True)
        tube([(x, -D / 2 + .02, z - wh / 2), (x, -D / 2 + .02, z + wh / 2)], .018, C, h)
        tube([(x - ww / 2, -D / 2 + .02, z), (x + ww / 2, -D / 2 + .02, z)], .018, C, h)
        box(ww + .24, .16, .07, M["stone"], (x, -D / 2 - .1, z - wh / 2 - .11), h, .02)
        for s in (-1, 1):
            hinge = empty((x + s * ww / 2, -D / 2 - .13, z), h)
            slab(rrect(ww / 2, wh + .02, .03), .06, W_, (-s * ww / 4, 0, 0), hinge, UP, .012,
                 [rrect(ww / 2 - .13, .05, .022, 3, cy=y_) for y_ in (-.24, -.12, 0, .12, .24)])
            for zz in (-.25, .25):
                rivet((-s * .02, -.02, zz), hinge, .03, Br)
            sh.append((hinge, s))
    for x in (-.92, .92):
        L_ = glow_light((x, -D / 2 - .35, 1.0), 6, .5, h)
        L_.rotation_euler = (math.radians(90), 0, 0)
    k = empty((0, 0, 0), h)
    hoop(.21, .065, Br, (0, -.95, 0), k, UP)
    hoop(.1, .025, Br, (0, -.95, 0), k, UP)
    span(rod(Br, .055, k), (0, -.75, 0), (0, -.02, 0))
    for yy, ln in ((-.12, .2), (-.25, .13)):
        box(.06, .08, ln, Br, (0, yy, -ln), k, .012)
    hoop(.075, .022, Br, (0, -.7, 0), k, (TAU / 4, 0, 0))

    def up(t):
        cam(t)
        shut = move(t, .36, .52) - move(t, .82, .96)
        for hinge, s in sh:
            hinge.rotation_euler.z = -s * (1 - shut) * 2.6
        g = move(t, .1, .24) - move(t, .62, .76)
        k.location = (0, mix(-D / 2 - .75, -D / 2 + .02, g), .9)
        k.rotation_euler.y = (move(t, .25, .35) - move(t, .54, .62)) * TAU / 4
    return done(up)


def review():
    """Cards on a wheel: a missed one keeps coming back round."""
    cam = scene(13, pos=(0, -10.2, 5.2), look=(0, -.1, .7), lens=61, fstop=.3, focus=(0, -2.1, .95), drift=(.3, .08))
    I, C, Br = M["ivory"], M["copper"], M["brass"]
    p = empty()
    puck(2.75, .2, M["walnut"], (0, 0, 0), p, .05)
    hoop(2.7, .03, C, (0, 0, .2), p)
    hoop(1.55, .022, C, (0, 0, .205), p)
    lathe([(0, .2), (1.1, .2), (1.14, .26), (1.08, .36), (.7, .42), (.34, .48), (.3, .7), (.36, .76), (.3, .84), (0, .86)], C, parent=p)
    ball(Br, .17, (0, 0, .98), p)
    for i in range(40):
        a = i / 40 * TAU
        box(.035, .14, .012, Br, (2.52 * math.cos(a), 2.52 * math.sin(a), .198), p, .003).rotation_euler.z = a + TAU / 4
    n = 10
    random.seed(9)
    for i in range(n):
        a = i / n * TAU - TAU / 4
        q = empty((2.08 * math.cos(a), 2.08 * math.sin(a), .2), p)
        q.rotation_euler.z = a + TAU / 4
        o = i % 5 == 0
        box(.62, .2, .13, C, (0, .02, 0), q, .03)
        card = empty((0, 0, .09), q)
        card.rotation_euler.x = -.12
        c_ = box(1.02, .085, 1.36, M["hot"] if o else I, parent=card, bevel=.04)
        lit(c_)
        ink = M["ink"] if o else M["ash"]
        for j in range(4):
            w = (.62, .5, .66, .34)[j] - random.uniform(0, .1)
            slab(rrect(w, .075, .03), .014, ink, (-.36 + w / 2, -.05, 1.02 - j * .2), card, UP, .003)
        puck(.07, .02, C, (.34, -.05, .2), card, .006).rotation_euler = UP
    spill = glow_light((0, -3.0, 1.0), 14, .9)
    spill.rotation_euler = (math.radians(75), 0, 0)

    def up(t):
        cam(t)
        p.rotation_euler.z = TAU / 2 * t
    return done(up)


def practice():
    """Aim at the centre, again and again."""
    cam = scene(14, pos=(1.9, -8.6, 6.8), look=(0, -.25, .25), lens=58, fstop=.3, focus=(0, -.6, .9), drift=(.3, .08))
    I, C, Br = M["ivory"], M["copper"], M["brass"]
    puck(2.62, .14, M["walnut"], (0, 0, 0), bevel=.05)
    hoop(2.56, .035, C, (0, 0, .14))
    for i in range(48):
        a = i / 48 * TAU
        box(.03 if i % 4 else .05, .1 if i % 4 else .17, .014, Br, (2.42 * math.cos(a), 2.42 * math.sin(a), .136), bevel=.003).rotation_euler.z = a + TAU / 4
    rings = []
    for r_out, r_in, m_ in ((2.24, 1.72, I), (1.72, 1.22, M["slate"]), (1.22, .76, I)):
        e = empty()
        puck(r_out, .26, m_, parent=e, bevel=.06, r_in=r_in)
        hoop((r_out + r_in) / 2, .012, C, (0, 0, .262), e)
        hoop(r_in, .03, C, (0, 0, .23), e)
        rings.append(e)
    c = empty()
    puck(.76, .22, C, parent=c, bevel=.05)
    lit(lathe([(.66, .2), (.64, .3), (.54, .42), (.36, .5), (.16, .55), (.0001, .565)], M["hot-flat"], parent=c, sharp=80))
    hoop(.68, .035, Br, (0, 0, .22), c)
    spill = glow_light((0, 0, 1.7), 20, .7, c)

    def up(t):
        cam(t)
        for i, o in enumerate(rings):
            o.location.z = .12 + .1 * (3 - i) * (.75 + .5 * math.sin(t * TAU - (2 - i) * .9))
        c.location.z = .12 + .48 * (.8 + .4 * math.sin(t * TAU + .9))
    return done(up)


def bubble(w, h, side):
    """A speech bubble outline with its tail at the lower left (side -1) or right (1)."""
    r = rrect(w, h, .36, 12)
    x = side * w * .24
    tail = [(x - .24, -h / 2), (x + side * .42, -h / 2 - .46), (x + .24, -h / 2)]
    out = []
    for i, p in enumerate(r):
        out.append(p)
        q = r[(i + 1) % len(r)]
        if abs(p[1] + h / 2) < 1e-4 and abs(q[1] + h / 2) < 1e-4 and p[0] < q[0]:
            out += tail
    return out


def ask():
    """A question and an answer on its way."""
    cam = scene(15, pos=(-2.4, -10.6, 3.5), look=(0, -.1, 1.55), lens=68, fstop=.32, focus=(1.0, -.6, 1.4), drift=(.34, .1))
    I, C, Br = M["ivory"], M["copper"], M["brass"]
    A, B = empty((-1.2, .5, 2.15)), empty((1.12, -.45, 1.45))
    for p, m_, w, h, side, stemz in ((A, I, 2.55, 1.62, -1, 2.15), (B, M["hot"], 2.3, 1.42, 1, 1.45)):
        o = slab(bubble(w, h, side), .3, m_, parent=p, rot=UP, bevel=.09)
        if p is B:
            lit(o)
        tube([(x_, -.165, y_) for x_, y_ in rrect(w - .2, h - .2, .28, 10)], .014, Br if p is B else C, p, True)
        x, y = p.location.x, p.location.y + .1
        span(rod(C, .038), (x, y, 0), (x, y, stemz - h / 2 + .05))
        puck(.42, .14, M["walnut"], (x, y, 0), bevel=.04)
        hoop(.2, .025, C, (x, y, .145))
    for j, w in enumerate((1.75, 1.45, .95)):
        x_ = -.9
        random.seed(40 + j)
        while x_ < -.9 + w - .1:
            ww = min(random.uniform(.18, .46), -.9 + w - x_)
            slab(rrect(ww, .12, .05), .03, M["ink"], (x_ + ww / 2, -.165, .34 - j * .33), A, UP, .008)
            x_ += ww + .07
    dots = []
    for j in range(3):
        e = empty(((j - 1) * .52, -.2, 0), B)
        ball(I, .15, parent=e)
        hoop(.165, .016, C, (0, .04, 0), e, UP)
        dots.append(e)
    spill = glow_light((1.2, -1.5, 1.5), 16, .8)
    spill.rotation_euler = (math.radians(90), 0, 0)

    def up(t):
        cam(t)
        A.rotation_euler.y = .045 * math.sin(t * TAU)
        B.rotation_euler.y = -.045 * math.sin(t * TAU + .7) + .045 * math.sin(.7)
        for j, d in enumerate(dots):
            u = (t * 3 - j * .14) % 1
            d.location.z = .2 * math.sin(clamp(u * 2.2) * TAU / 2)
    return done(up)


from big import hero
from film import film

SCENES = {"hero": hero, "film": film, "f1-what-is-ai": f1, "f2-learning-from-data": f2, "f3-how-llms-work": f3, "f4-limits": f4, "t1-prompt-basics": t1, "t2-iterate": t2, "t3-verify": t3, "t4-ai-as-tutor": t4, "e1-integrity": e1, "e2-citing-ai": e2, "e3-bias": e3, "e4-privacy-impact": e4, "review": review, "practice": practice, "ask": ask}
