# UniPazar ornek ilan gorselleri. Calistirma:
#   blender -b --factory-startup -P art/urunler.py -- <cikti klasoru> [urun ...]
import bpy, math, os, sys
from mathutils import Vector, Matrix, Euler

ARGS = sys.argv[sys.argv.index('--') + 1:]
OUT, ONLY = ARGS[0], ARGS[1:]
os.makedirs(OUT, exist_ok=True)
PI = math.pi
R = math.radians


def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c] + [1]


def mat(color, rough=.45, metal=0, coat=0, emit=0):
    key = f'{color}{rough}{metal}{coat}{emit}'
    m = bpy.data.materials.get(key)
    if m: return m
    m = bpy.data.materials.new(key); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = lin(color)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat
    if emit:
        b.inputs['Emission Color'].default_value = lin(color); b.inputs['Emission Strength'].default_value = emit
    return m


def put(o, m, loc=(0, 0, 0), rot=(0, 0, 0), smooth=True):
    if o.name not in bpy.context.scene.collection.objects: bpy.context.scene.collection.objects.link(o)
    o.location = loc; o.rotation_euler = [R(a) for a in rot]
    o.data.materials.clear(); o.data.materials.append(m)
    if smooth and o.type == 'MESH':
        for p in o.data.polygons: p.use_smooth = True
    PARTS.append(o)
    return o


def bevel(o, w, seg=4):
    if w:
        b = o.modifiers.new('b', 'BEVEL'); b.width = w; b.segments = seg; b.limit_method = 'ANGLE'; b.harden_normals = True
    return o


def box(size, m, loc=(0, 0, 0), rot=(0, 0, 0), b=.03):
    x, y, z = (s / 2 for s in size)
    me = bpy.data.meshes.new('box')
    me.from_pydata([(sx * x, sy * y, sz * z) for sz in (-1, 1) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [],
                   [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])
    return bevel(put(bpy.data.objects.new('box', me), m, loc, rot), b)


def lathe(profile, m, loc=(0, 0, 0), rot=(0, 0, 0), n=64, b=0, scale=(1, 1, 1)):
    """profile: [(yaricap, z)...] ekseni etrafinda dondurur"""
    v = [(r * math.cos(2 * PI * i / n) * scale[0], r * math.sin(2 * PI * i / n) * scale[1], z * scale[2]) for r, z in profile for i in range(n)]
    f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(profile) - 1) for i in range(n)]
    if profile[0][0] > 1e-4: f.append(tuple(reversed(range(n))))
    if profile[-1][0] > 1e-4: f.append(tuple((len(profile) - 1) * n + i for i in range(n)))
    me = bpy.data.meshes.new('lathe'); me.from_pydata(v, [], f); me.validate()
    return bevel(put(bpy.data.objects.new('lathe', me), m, loc, rot), b, 3)


def cyl(r, h, m, loc=(0, 0, 0), rot=(0, 0, 0), b=.02, n=64):
    return lathe([(r, -h / 2), (r, h / 2)], m, loc, rot, n, b)


def ball(r, m, loc=(0, 0, 0), scale=(1, 1, 1), rot=(0, 0, 0)):
    return lathe([(r * math.sin(PI * i / 32), -r * math.cos(PI * i / 32)) for i in range(33)], m, loc, rot, 64, 0, scale)


def ring(R1, r, m, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    pts = [(R1 * math.cos(2 * PI * i / 96) * scale[0], R1 * math.sin(2 * PI * i / 96) * scale[1], 0) for i in range(96)]
    return tube(pts, r, m, loc, rot, True)


def tube(pts, r, m, loc=(0, 0, 0), rot=(0, 0, 0), closed=False, curve=False):
    c = bpy.data.curves.new('tube', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 6; c.use_fill_caps = True
    if curve:
        s = c.splines.new('BEZIER'); s.bezier_points.add(len(pts) - 1)
        for p, q in zip(s.bezier_points, pts): p.co = q; p.handle_left_type = p.handle_right_type = 'AUTO'
        s.resolution_u = 24
    else:
        s = c.splines.new('POLY'); s.points.add(len(pts) - 1)
        for p, q in zip(s.points, pts): p.co = (*q, 1)
    s.use_cyclic_u = closed
    return put(bpy.data.objects.new('tube', c), m, loc, rot)


def slab(pts, h, m, loc=(0, 0, 0), rot=(0, 0, 0), b=.04, curve=True, holes=()):
    """Kapali cizgiden kalinlik verilmis levha"""
    c = bpy.data.curves.new('slab', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = h / 2 - b; c.bevel_depth = b; c.bevel_resolution = 4; c.offset = -b
    for ring_ in (pts, *holes):
        s = c.splines.new('BEZIER'); s.bezier_points.add(len(ring_) - 1); s.use_cyclic_u = True; s.resolution_u = 24
        for p, q in zip(s.bezier_points, ring_):
            p.co = (*q, 0); p.handle_left_type = p.handle_right_type = 'AUTO' if curve else 'VECTOR'
    return put(bpy.data.objects.new('slab', c), m, loc, rot)


WHITE, INK, SKY = '#f4f2ee', '#17232c', '#5bc5ec'
black = lambda r=.4: mat('#1b1e22', r)
steel = lambda: mat('#c9ccd0', .28, 1)
wood = lambda c='#b9824f': mat(c, .55)


def laptop():
    sil = mat('#b9bec5', .35, .8)
    box((2.5, 1.7, .09), sil, (0, 0, .055), b=.035)
    for r in range(5):
        n = 12
        for i in range(n):
            box((.155, .15, .03), black(.6), (-.97 + i * .176, .42 - r * .185, .108), b=.012)
    box((.8, .42, .012), mat('#a4aab2', .3, .6), (0, -.6, .102), b=.004)
    a = 18
    top = Matrix.Translation((0, .84, .09)) @ Matrix.Rotation(R(a), 4, 'X').inverted()
    for size, m, off, b in (((2.5, .06, 1.62), sil, (0, 0, .81), .028), ((2.38, .01, 1.48), black(.2), (0, -.032, .82), .004), ((2.26, .01, 1.34), mat('#2c7fb8', .25, 0, 0, .9), (0, -.037, .82), .003),
                            ((1.0, .01, .62), mat(WHITE, .3, 0, 0, .8), (-.35, -.043, .92), .003), ((.62, .01, .9), mat(SKY, .3, 0, 0, .9), (.62, -.043, .82), .003)):
        o = box(size, m, b=b); o.matrix_world = top @ Matrix.Translation(off)


def phone():
    body = mat('#e8e3da', .25, .1, .4)
    M = Matrix.Translation((0, 0, .02)) @ Euler((R(-16), 0, R(8))).to_matrix().to_4x4()
    def p(o, loc, rot=(0, 0, 0)): o.matrix_world = M @ Matrix.Translation(loc) @ Euler([R(x) for x in rot]).to_matrix().to_4x4()
    p(box((1.12, .11, 2.3), body, b=.05), (0, 0, 1.15))
    p(box((.52, .05, .52), mat('#ded8ce', .2, .1, .4), b=.02), (-.24, -.07, 1.95))
    for x, z in ((-.36, 2.07), (-.12, 1.83)):
        p(cyl(.115, .05, steel(), b=.012), (x, -.105, z), (90, 0, 0)); p(cyl(.085, .056, black(.08), b=.01), (x, -.108, z), (90, 0, 0))
    p(cyl(.035, .02, mat('#fff4cf', .3), b=.004), (-.12, -.1, 2.07), (90, 0, 0))
    box((.8, .5, .34), wood(), (.02, .42, .17), (0, 0, 8), .04)


def headphones():
    c, d = mat('#efece6', .4, 0, .2), mat('#3a4652', .7)
    arc = [(.86 * math.cos(R(a)), 0, .95 + 1.0 * math.sin(R(a))) for a in range(0, 181, 6)]
    tube(arc, .075, c)
    tube([(x * .93, y, z - .055) for x, y, z in arc[6:-6]], .085, d)
    for s in (-1, 1):
        box((.09, .16, .55), steel(), (s * .87, 0, .82), b=.03)
        cyl(.42, .22, c, (s * .9, 0, .5), (0, 90, 0), .08); ring(.3, .12, d, (s * .72, 0, .5), (0, 90, 0)); cyl(.2, .02, mat(SKY, .3, .2), (s * 1.015, 0, .5), (0, 90, 0), .008)


def gamepad():
    out = [(-.55, .62), (0, .56), (.55, .62), (1.0, .45), (1.28, -.35), (1.12, -.85), (.82, -.72), (.45, -.25), (0, -.22), (-.45, -.25), (-.82, -.72), (-1.12, -.85), (-1.28, -.35), (-1.0, .45)]
    T = (0, 0, .5), (28, 0, 0)
    M = Matrix.Translation(T[0]) @ Euler([R(x) for x in T[1]]).to_matrix().to_4x4()
    def p(o, loc, rot=(0, 0, 0)): o.matrix_world = M @ Matrix.Translation(loc) @ Euler([R(x) for x in rot]).to_matrix().to_4x4()
    p(slab(out, .42, mat('#22282f', .45), b=.17), (0, 0, 0))
    for x in (-.38, .38):
        p(cyl(.2, .06, black(.6), b=.02), (x, -.1, .21)); p(lathe([(.09, 0), (.09, .12), (.17, .15), (.17, .2), (.1, .19), (0, .185)], black(.7)), (x, -.1, .22))
    for x, y, c in ((.78, .38, '#54b88a'), (.94, .22, '#e2574c'), (.78, .06, '#4d8fe0'), (.62, .22, '#e58fb8')): p(cyl(.075, .06, mat(c, .3, 0, .4), b=.02), (x, y, .225))
    p(box((.36, .11, .06), black(.35), b=.02), (-.78, .22, .22)); p(box((.11, .36, .06), black(.35), b=.02), (-.78, .22, .22))
    p(box((.52, .3, .03), mat('#30383f', .3), b=.012), (0, .3, .215)); p(box((.52, .03, .02), mat(SKY, .3, 0, 0, 2), b=.005), (0, .47, .21))
    box((.9, .4, .22), mat('#dcd6ca', .7), (0, .55, .11), b=.04)


def watch():
    strap = mat('#2f6f8f', .7)
    for s in (0,):
        n, r = 72, .78
        v, f = [], []
        for i in range(n + 1):
            a = 2 * PI * i / n; rx, rz = r * .95 * math.cos(a), r * math.sin(a)
            w = .28 - .05 * max(0, -math.sin(a))
            for y in (-w, w): v.append((rx, y, rz + r + .02))
        f = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)]
        me = bpy.data.meshes.new('strap'); me.from_pydata(v, [], f)
        o = put(bpy.data.objects.new('strap', me), strap); so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness = .07; bevel(o, .02)
        o.rotation_euler = (0, 0, R(90))
    M = Matrix.Translation((0, -.75, .95)) @ Euler((R(90 - 12), 0, 0)).to_matrix().to_4x4()
    def p(o, loc, rot=(0, 0, 0)): o.matrix_world = M @ Matrix.Translation(loc) @ Euler([R(x) for x in rot]).to_matrix().to_4x4()
    p(box((.86, 1.0, .24), mat('#2a2f35', .25, .8), b=.11), (0, 0, 0)); p(box((.74, .88, .02), black(.05), b=.008), (0, 0, .122))
    for r, c, a in ((.29, '#ff5a5f', 300), (.22, '#8ee05b', 230), (.15, SKY, 160)):
        p(tube([(r * math.cos(R(90 - q)), r * math.sin(R(90 - q)), 0) for q in range(0, a, 6)], .026, mat(c, .4, 0, 0, 1.6)), (0, 0, .135))
    p(cyl(.07, .06, steel(), b=.015), (.45, .16, 0), (0, 90, 0))


def calculator():
    M = Matrix.Translation((0, 0, .32)) @ Euler((R(24), 0, R(6))).to_matrix().to_4x4()
    def p(o, loc): o.matrix_world = M @ Matrix.Translation(loc)
    p(box((1.3, 2.3, .17), mat('#2b333b', .5), b=.07), (0, 0, 0)); p(box((1.1, .52, .02), mat('#b8c9b0', .3), b=.008), (0, .72, .088)); p(box((1.16, .58, .012), black(.3), b=.005), (0, .72, .085))
    for i, h in enumerate((.18, .3, .12, .24)): p(box((.05, h, .01), mat('#38443a', .5), b=0), (.2 + i * .09, .7, .1))
    for r in range(6):
        for c in range(5):
            col = '#5b6670' if r < 2 else ('#e98a3a' if c == 4 and r in (2, 3) else SKY if (r, c) == (5, 4) else '#e9e6df')
            p(box((.17, .15, .06), mat(col, .45), b=.025), (-.44 + c * .22, .26 - r * .23, .1))
    box((1.0, .3, .3), mat('#d8d2c6', .7), (0, .75, .15), (0, 0, 6), .04)


def _book(w, d, h, color, loc, rot=0, label=True, up=False):
    M = Matrix.Translation(loc) @ Euler((R(90) if up else 0, 0, R(rot))).to_matrix().to_4x4()
    def p(o, l): o.matrix_world = M @ Matrix.Translation(l)
    c = mat(color, .5, 0, .1)
    for z in (0, h - .035): p(box((w, d, .035), c, b=.01), (0, 0, z + .0175))
    p(box((.035, d, h), c, b=.012), (-w / 2 + .0175, 0, h / 2)); p(box((w - .08, d - .1, h - .06), mat('#f3ecdc', .9), b=.004), (0, 0, h / 2))
    if label:
        p(box((w * .62, d * .2, .008), mat(WHITE, .6), b=0), (.02, d * .2, h + .003)); p(box((w * .4, d * .035, .008), mat(WHITE, .6), b=0), (.02, -d * .28, h + .003))
    for q in (.25, .75): p(box((.012, d * .08, h * .5), mat(WHITE, .6), b=0), (-w / 2 - .003, -d / 2 + d * q, h / 2))


def books():
    z = 0
    for w, d, h, c, r in ((1.6, 2.1, .34, '#20567a', 4), (1.5, 2.0, .26, '#d8583f', -7), (1.45, 1.95, .3, '#e9b23c', 6), (1.3, 1.8, .2, '#3f8f6b', -3)):
        _book(w, d, h, c, (0, 0, z), 90 + r); z += h


def novel():
    _book(1.35, 1.95, .24, '#7a3e63', (.12, .1, 0), 78); _book(1.25, 1.85, .2, '#e8d9b8', (0, 0, .24), 96)
    tube([(.1, -.2, .47), (.2, -.62, .46), (.3, -.95, .1), (.32, -1.1, .02)], .018, mat('#d8583f', .6), curve=True)


def lamp():
    c = mat(SKY, .35, 0, .4)
    lathe([(.0, 0), (.55, 0), (.55, .06), (.5, .1), (.0, .12)], c, (0, .25, 0)); ball(.09, steel(), (0, .25, .16))
    A, B, C = Vector((0, .25, .16)), Vector((-.55, .35, 1.35)), Vector((.35, -.05, 2.1))
    tube([A, B], .035, steel()); tube([B, C], .035, steel()); ball(.075, c, B); ball(.075, c, C)
    lathe([(.08, .34), (.13, .3), (.17, .18), (.46, -.2), (.44, -.2), (.15, .16), (.0, .2)], c, C + Vector((.18, -.1, -.12)), (0, -28, -20)); ball(.13, mat('#fff1c4', .4, 0, 0, 9), C + Vector((.24, -.12, -.2)))


def kettle():
    s = mat('#e9e4da', .3, 0, .5)
    lathe([(0, 0), (.72, 0), (.74, .08), (.72, .12)], black(.5)); lathe([(.7, .13), (.72, .2), (.62, 1.1), (.5, 1.45), (.46, 1.5)], s); lathe([(.47, 1.49), (.44, 1.56), (.1, 1.62), (0, 1.62)], black(.4)); ball(.07, black(.4), (0, 0, 1.67))
    tube([(.42, 0, 1.5), (.95, 0, 1.52), (1.05, 0, 1.0), (.7, 0, .45)], .075, black(.45), curve=True)
    slab([(-.2, 0), (0, -.17), (.2, 0), (0, .2)], .3, s, (-.62, 0, 1.28), (0, 62, 0), .05); cyl(.045, .02, mat(SKY, .3, 0, 0, 3), (.0, -.735, .3), (90, 0, 0), .005); box((.05, .02, .62), mat('#9fd3e8', .1), (-.25, -.655, .75), (6, 0, -20), .008)


def mug():
    for x, y, c, r in ((-.42, .2, '#d8583f', 200), (.5, -.15, '#2f6f8f', -20)):
        lathe([(0, 0), (.4, 0), (.45, .05), (.46, .95), (.43, .97), (.41, .95), (.4, .1), (0, .08)], mat(c, .3, 0, .5), (x, y, 0)); lathe([(0, .82), (.405, .82)], mat('#4a2d1c', .2), (x, y, 0))
        q = Matrix.Translation((x, y, 0)) @ Euler((0, 0, R(r))).to_matrix().to_4x4()
        o = tube([(.44, 0, .8), (.72, 0, .76), (.76, 0, .4), (.44, 0, .22)], .06, mat(c, .3, 0, .5), curve=True); o.matrix_world = q


def backpack():
    c, d = mat('#2d5f86', .85), mat('#234c6c', .85)
    box((1.5, .75, 2.0), c, (0, 0, 1.02), b=.33); box((1.2, .36, .95), d, (0, -.42, .66), b=.15); box((.95, .2, .42), d, (0, -.38, 1.5), b=.09)
    tube([(-.42, -.58, .98), (0, -.62, 1.0), (.42, -.58, .98)], .02, mat('#e9b23c', .4), curve=True); tube([(-.6, -.36, 1.55), (-.4, -.3, 1.86), (0, -.3, 1.95), (.4, -.3, 1.86), (.6, -.36, 1.55)], .02, mat('#e9b23c', .4), curve=True)
    tube([(-.2, .05, 1.98), (-.15, .05, 2.22), (.15, .05, 2.22), (.2, .05, 1.98)], .045, d, curve=True)
    for s in (-1, 1): tube([(s * .4, .3, 1.8), (s * .72, .6, 1.4), (s * .72, .6, .6), (s * .55, .32, .2)], .07, d, curve=True)
    box((.3, .02, .16), mat(WHITE, .7), (0, -.61, .72), b=.01)


def cap():
    c = mat('#d8583f', .85)
    lathe([(.8, 0), (.8, .12), (.74, .4), (.55, .66), (.28, .8), (0, .83)], c, (0, .15, .12), scale=(1, 1.1, 1)); ball(.06, c, (0, .15, .96))
    slab([(-.74, 0), (-.7, -.6), (0, -.98), (.7, -.6), (.74, 0), (0, -.2)], .06, mat('#b8452f', .85), (0, -.25, .14), (-7, 0, 0), .02)
    for a in range(0, 180, 60): tube([(.8 * math.sin(t) * math.cos(R(a)), .15 + .88 * math.sin(t) * math.sin(R(a)), .12 + .84 * math.cos(t)) for t in [x * PI / 40 - PI / 2 + .1 for x in range(38)]], .008, mat('#a83c28', .8))
    cyl(.24, .03, mat(WHITE, .7), (0, -.71, .5), (68, 0, 0), .01)


def guitar():
    M = Matrix.Translation((0, .1, .03)) @ Euler((R(78), 0, R(0))).to_matrix().to_4x4() @ Euler((0, 0, R(-10))).to_matrix().to_4x4()
    def p(o, loc, rot=(0, 0, 0)): o.matrix_world = M @ Matrix.Translation(loc) @ Euler([R(x) for x in rot]).to_matrix().to_4x4()
    body = [(0, 0), (.42, .06), (.62, .4), (.5, .78), (.4, .98), (.46, 1.25), (.3, 1.5), (0, 1.55), (-.3, 1.5), (-.46, 1.25), (-.4, .98), (-.5, .78), (-.62, .4), (-.42, .06)]
    p(slab(body, .3, wood('#8a4b25'), b=.03), (0, 0, 0)); p(slab([(x * .95, .04 + y * .95) for x, y in body], .02, mat('#e0a35a', .3, 0, .4), b=.008), (0, 0, .152))
    p(cyl(.19, .012, black(.9), b=0), (0, 1.0, .166)); p(ring(.215, .014, mat('#3b2414', .5)), (0, 1.0, .165))
    p(box((.17, 1.35, .07), wood('#3b2414'), b=.02), (0, 1.95, .17)); p(box((.24, .36, .06), wood('#8a4b25'), b=.02), (0, 2.78, .15)); p(box((.42, .08, .05), wood('#3b2414'), b=.015), (0, .42, .18))
    for i in range(9): p(box((.17, .012, .012), steel(), b=0), (0, 1.36 + i * .14 - i * i * .004, .208))
    for i in range(6):
        x = -.06 + i * .024
        p(tube([(x, .42, .21), (x, 2.66, .215)], .004, steel()), (0, 0, 0))
    for s in (-1, 1):
        for i in range(3): p(cyl(.03, .1, steel(), b=.008), (s * .15, 2.67 + i * .11, .15), (0, 90, 0))


def bike():
    f, k = mat(SKY, .3, .1, .5), black(.6)
    W1, W2, r = (-1.0, .62), (1.05, .62), .6
    for x, z in (W1, W2):
        ring(r, .045, k, (x, 0, z), (90, 0, 0)); ring(r - .06, .02, steel(), (x, 0, z), (90, 0, 0)); cyl(.05, .16, steel(), (x, 0, z), (90, 0, 0), .01)
        for i in range(14): a = PI * i / 14; tube([(x - .54 * math.cos(a), 0, z - .54 * math.sin(a)), (x + .54 * math.cos(a), 0, z + .54 * math.sin(a))], .005, steel())
    BB, S, H, HB = (-.15, 0, .55), (-.42, 0, 1.38), (.72, 0, 1.42), (.78, 0, 1.2)
    for a, b, t in ((BB, S, .04), (S, H, .04), (BB, HB, .045), ((W1[0], .07, .62), BB, .025), ((W1[0], .07, .62), S, .022), ((W1[0], -.07, .62), BB, .025), ((W1[0], -.07, .62), S, .022), (H, HB, .05), (HB, (W2[0], .08, .62), .028), (HB, (W2[0], -.08, .62), .028)): tube([a, b], t, f)
    tube([S, (-.47, 0, 1.55)], .028, steel()); slab([(-.28, .0), (-.2, .13), (.1, .05), (.26, 0), (.1, -.05), (-.2, -.13)], .1, mat('#5a3420', .6), (-.46, 0, 1.6), (0, -3, 0), .04)
    tube([H, (.69, 0, 1.6)], .025, steel()); tube([(.55, .42, 1.62), (.75, .3, 1.64), (.69, 0, 1.6), (.75, -.3, 1.64), (.55, -.42, 1.62)], .025, steel(), curve=True)
    for s in (-1, 1): tube([(.58, s * .4, 1.62), (.42, s * .45, 1.61)], .035, mat('#5a3420', .6))
    cyl(.17, .02, steel(), (-.15, -.08, .55), (90, 0, 0), .005); tube([(-.15, -.12, .55), (.02, -.13, .3)], .02, steel()); box((.16, .1, .04), k, (.02, -.2, .28), b=.01); tube([(-.15, .12, .55), (-.32, .13, .8)], .02, steel()); box((.16, .1, .04), k, (-.32, .2, .82), b=.01)
    tube([(-1.0, -.09, .67), (-.15, -.09, .72)], .01, k); tube([(-1.0, -.09, .57), (-.15, -.09, .38)], .01, k); tube([(-.6, 0, 0), (-.5, .3, .02), (-.62, .05, .5)], .015, k)


def skateboard():
    n, v, f = 40, [], []
    for i in range(n + 1):
        t = -1 + 2 * i / n; x = t * 1.45; z = .36 + max(0, abs(x) - .95) ** 1.6 * .55
        w = .4 * math.sqrt(max(.02, 1 - max(0, (abs(x) - 1.0) / .46) ** 2)) if abs(x) > 1 else .4
        for y in (-1, -.5, 0, .5, 1): v.append((x, y * w, z + .03 * y * y))
    for i in range(n):
        for j in range(4): a = i * 5 + j; f.append((a, a + 5, a + 6, a + 1))
    for off, m, th in ((0, wood('#d9a066'), .05), (.052, black(.95), .012)):
        me = bpy.data.meshes.new('deck'); me.from_pydata([(a, b, c + off) for a, b, c in v], [], f); o = put(bpy.data.objects.new('deck', me), m); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = th; q.offset = -1
    for x in (-.85, .85):
        box((.3, .22, .1), steel(), (x, 0, .27), b=.03); tube([(x, -.34, .17), (x, .34, .17)], .03, steel())
        for s in (-1, 1): cyl(.16, .16, mat('#f2c14e', .4), (x, s * .34, .16), (90, 0, 0), .04); cyl(.05, .17, steel(), (x, s * .34, .16), (90, 0, 0), .01)


def basketball():
    b, k = mat('#d9702b', .7), black(.7); z = .98
    ball(.95, b, (0, 0, z)); r = .945
    for rot in ((90, 0, 20), (0, 90, 20), (0, 0, 0)): ring(r, .018, k, (0, 0, z), (rot[0] + 12, rot[1] + 8, rot[2]))
    q = Euler((R(12), R(8), R(20))).to_matrix().to_4x4()
    for s in (-1, 1):
        pts = []
        for i in range(96):
            a = 2 * PI * i / 96; d = Vector((s * (.62 - .0), .62 * math.cos(a), .62 * math.sin(a) * 1.2)); d = Vector((s * .75, .8 * math.cos(a), .8 * math.sin(a))).normalized() * r; pts.append(d)
        o = tube(pts, .018, k, closed=True); o.matrix_world = Matrix.Translation((0, 0, z)) @ q


def dumbbell():
    for y, r, c in ((.42, 14, '#2f6f8f'), (-.5, -10, '#2f6f8f')):
        q = Matrix.Translation((0, y, .36)) @ Euler((0, 0, R(r))).to_matrix().to_4x4()
        for o, l in ((cyl(.1, 1.5, steel(), b=.01), 0), (cyl(.4, .42, mat(c, .6), b=.07, n=6), -.72), (cyl(.4, .42, mat(c, .6), b=.07, n=6), .72), (cyl(.2, .435, mat(WHITE, .6), b=.01), .72), (cyl(.2, .435, mat(WHITE, .6), b=.01), -.72)):
            o.matrix_world = q @ Matrix.Translation((l, 0, -.01)) @ Euler((0, R(90), 0)).to_matrix().to_4x4() @ Euler((0, 0, R(30))).to_matrix().to_4x4()


def camera():
    k = mat('#23272c', .75)
    box((1.9, .62, 1.15), k, (0, 0, .6), b=.09); box((1.9, .63, .32), mat('#c6c9cd', .3, .8), (0, 0, 1.05), b=.07); box((.62, .56, .3), mat('#c6c9cd', .3, .8), (0, 0, 1.3), b=.08); box((.32, .3, 1.0), k, (-.86, -.22, .55), b=.12)
    for r, h, y, m in ((.5, .2, -.38, steel()), (.46, .4, -.6, black(.4)), (.48, .1, -.72, black(.8)), (.43, .1, -.82, black(.3))): cyl(r, h, m, (.12, y, .6), (90, 0, 0), .02)
    ball(.4, mat('#1a3550', .03, .3, 1), (.12, -.62, .6), (1, .62, 1)); cyl(.13, .14, steel(), (-.62, 0, 1.26), b=.03); cyl(.17, .1, black(.5), (.65, 0, 1.26), b=.02); box((.2, .02, .09), mat('#fff4cf', .2), (.0, -.285, 1.34), b=.01); cyl(.03, .03, mat('#d8583f', .4, 0, 0, 1), (.72, -.32, 1.05), (90, 0, 0), .005)
    tube([(-.95, 0, 1.0), (-1.4, .3, .5), (-1.3, .5, .05), (0, 1.0, .04), (1.3, .5, .05), (1.4, .2, .5), (.95, 0, 1.0)], .035, mat('#8a4b25', .7), curve=True)


def plant():
    lathe([(0, 0), (.42, 0), (.56, .72), (.6, .74), (.6, .86), (.52, .86), (.5, .76), (0, .74)], mat('#d98a62', .85)); lathe([(0, .78), (.5, .78)], mat('#4a3526', 1))
    import random; random.seed(4)
    for i in range(17):
        a, t, L = i * 2.4, .25 + .55 * ((i * 7) % 17) / 17, .7 + .5 * ((i * 5) % 11) / 11
        d = Vector((math.cos(a) * t, math.sin(a) * t, 1)).normalized(); e = Vector((0, 0, .8)) + d * L
        tube([(0, 0, .75), tuple(Vector((0, 0, .8)) + d * L * .5 + Vector((0, 0, .06))), tuple(e)], .014, mat('#3f7a4a', .7), curve=True)
        o = ball(.3, mat('#3f8f57' if i % 3 else '#57a869', .45, 0, .2), scale=(.52, 1, .07)); o.matrix_world = Matrix.Translation(e + d * .16) @ (d + Vector((0, 0, -.35))).to_track_quat('Y', 'Z').to_matrix().to_4x4()


def chair():
    w = wood('#c58f58'); f = mat('#2f6f8f', .9)
    box((1.1, 1.05, .08), w, (0, 0, 1.0), b=.03); box((1.02, .97, .14), f, (0, 0, 1.09), b=.06)
    for x in (-.45, .45):
        tube([(x * 1.12, -.46, 0), (x, -.42, .98)], .045, w); tube([(x * 1.12, .54, 0), (x, .46, 1.0), (x * .98, .6, 2.15)], .045, w)
    for z in (1.55, 1.8, 2.05): box((.92, .05, .15), w, (0, .5 + (z - 1.0) * .12, z), (-6, 0, 0), .02)
    for y in (-.45, .5): tube([(-.49, y, .4), (.49, y, .4)], .025, w)


# urun: (fonksiyon, arka plan, kamera acisi, yukseklik, uzaklik carpani, bakis yuksekligi)
P = {
    'laptop': (laptop, '#cfe3ec', 24, 26, 1.12, .75), 'phone': (phone, '#f0d9c4', -14, 14, 1.0, 1.1), 'headphones': (headphones, '#e8cfc9', 28, 14, 1.0, 1.0), 'gamepad': (gamepad, '#cfd8ea', 14, 34, .95, .45),
    'watch': (watch, '#e6e0d3', 26, 14, .85, .85), 'calculator': (calculator, '#d6e6d8', 16, 38, .98, .35), 'books': (books, '#efe0c4', 28, 26, 1.0, .5), 'novel': (novel, '#dcd3e6', -24, 36, .95, .2),
    'lamp': (lamp, '#dfe7ec', 14, 10, 1.05, 1.15), 'kettle': (kettle, '#cfe0dc', 20, 12, .95, .85), 'mug': (mug, '#f0e2cf', 12, 24, .85, .42), 'backpack': (backpack, '#eadfcb', 28, 12, 1.08, 1.05),
    'cap': (cap, '#d3dfe6', 32, 20, .9, .42), 'guitar': (guitar, '#cfdfe6', 16, 8, 1.28, 1.42), 'bike': (bike, '#ece4d6', 18, 9, 1.28, .85), 'skateboard': (skateboard, '#d5e3da', 30, 24, 1.1, .25),
    'basketball': (basketball, '#d9e2ea', 20, 12, .95, .9), 'dumbbell': (dumbbell, '#e6dccf', 26, 34, .98, .3), 'camera': (camera, '#e3d6cc', 24, 18, 1.0, .65), 'plant': (plant, '#e9e3d8', 10, 12, 1.05, 1.0), 'chair': (chair, '#d3e0e0', 32, 14, 1.12, 1.1),
}

s = bpy.context.scene
for name, (fn, bg, ang, elev, dist, tz) in P.items():
    if ONLY and name not in ONLY: continue
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    PARTS = []
    fn()
    # zemin ve duvar tek egri yuzey
    n, v, f = 24, [], []
    prof = [(-14, 0), (3.2, 0)] + [(3.2 + 2.2 * math.sin(PI / 2 * i / n), 2.2 - 2.2 * math.cos(PI / 2 * i / n)) for i in range(1, n + 1)] + [(5.4, 16)]
    for y, z in prof: v += [(-22, y, z), (22, y, z)]
    f = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(prof) - 1)]
    me = bpy.data.meshes.new('zemin'); me.from_pydata(v, [], f); put(bpy.data.objects.new('zemin', me), mat(bg, .9))
    w = s.world or bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True
    b = next(q for q in w.node_tree.nodes if q.type == 'BACKGROUND'); b.inputs[0].default_value = lin('#ffffff'); b.inputs[1].default_value = .55
    for loc, size, power, col in (((-4.5, -4, 6), 3.5, 620, '#fff3e2'), ((5, -3.5, 3), 4, 170, '#e2efff'), ((1, 2.6, 5.5), 2, 160, '#ffffff')):
        l = bpy.data.lights.new('l', 'AREA'); l.size = size; l.energy = power; l.color = lin(col)[:3]; o = bpy.data.objects.new('l', l); s.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector((0, 0, .8)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(cam); s.camera = cam; cam.data.lens = 70
    s.render.engine = 'CYCLES'; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices()
    for d in pr.devices: d.use = d.type == 'OPTIX'
    s.cycles.device = 'GPU'; s.cycles.samples = 96; s.cycles.use_denoising = True
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = .15
    s.render.resolution_x = s.render.resolution_y = 800; s.render.image_settings.file_format = 'PNG'
    for i, (a, e, z) in enumerate(((ang, elev, 1), (ang - 58 if ang > 0 else ang + 50, elev + 12, .92))):
        d = Vector((math.sin(R(a)) * math.cos(R(e)), -math.cos(R(a)) * math.cos(R(e)), math.sin(R(e)))); T = Vector((0, 0, tz))
        cam.location = T + d * 7.4 * dist * z; cam.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
        s.render.filepath = f'{OUT}/{name}-{i + 1}.png'; bpy.ops.render.render(write_still=True)
    print('INFO', name)
