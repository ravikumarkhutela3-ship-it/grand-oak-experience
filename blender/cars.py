"""Builds the four cars used on the site. Run inside Blender.

Bodies are original shapes in the spirit of a German saloon, an Italian wedge and an
Italian mid-engined supercar, plus a plain hatchback. They carry no badges or logos.
Lengths run front (0) to back (L); the nose ends up facing -Y, which glTF turns into +Z.
"""
import bpy, bmesh, math
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

MATS = {
    'paint': ((0.5, 0.02, 0.02), 0.25, 0.3), 'glass': ((0.01, 0.013, 0.016), 0.04, 0.2), 'dark': ((0.012, 0.012, 0.013), 0.55, 0.0),
    'metal': ((0.55, 0.56, 0.58), 0.22, 1.0), 'lamp': ((0.9, 0.92, 0.95), 0.2, 0.0), 'tail': ((0.45, 0.005, 0.005), 0.2, 0.0),
}
ORDER = list(MATS)


def curve(pts, x, smooth=True):
    if x <= pts[0][0]: return pts[0][1]
    if x >= pts[-1][0]: return pts[-1][1]
    i = max(k for k in range(len(pts) - 1) if pts[k][0] <= x)
    (x0, y0), (x1, y1) = pts[i], pts[i + 1]
    t = (x - x0) / (x1 - x0)
    if not smooth: return y0 + (y1 - y0) * t
    def slope(k):
        if k == 0 or k == len(pts) - 1: return None
        a = (pts[k][1] - pts[k - 1][1]) / (pts[k][0] - pts[k - 1][0])
        b = (pts[k + 1][1] - pts[k][1]) / (pts[k + 1][0] - pts[k][0])
        return 0.0 if a * b <= 0 else 2 * a * b / (a + b)
    d = (y1 - y0) / (x1 - x0)
    m0, m1 = slope(i), slope(i + 1)
    m0 = 1.5 * d - 0.5 * m1 if m0 is None and m1 is not None else (d if m0 is None else m0)
    m1 = 1.5 * d - 0.5 * m0 if m1 is None else m1
    h = x1 - x0
    return (2*t**3 - 3*t*t + 1)*y0 + (t**3 - 2*t*t + t)*h*m0 + (3*t*t - 2*t**3)*y1 + (t**3 - t*t)*h*m1


def path(pts, n, smooth=True):
    """Even samples along a 2D polyline or a curve through its points."""
    fine = []
    for i in range(len(pts) - 1):
        p0, p1, p2, p3 = pts[max(i - 1, 0)], pts[i], pts[i + 1], pts[min(i + 2, len(pts) - 1)]
        for k in range(12):
            t = k / 12
            if smooth:
                fine.append(tuple(0.5 * (2*b + (c - a)*t + (2*a - 5*b + 4*c - d)*t*t + (3*b - a - 3*c + d)*t**3) for a, b, c, d in zip(p0, p1, p2, p3)))
            else:
                fine.append(tuple(b + (c - b) * t for b, c in zip(p1, p2)))
    fine.append(tuple(pts[-1]))
    run = [0.0]
    for a, b in zip(fine, fine[1:]): run.append(run[-1] + math.dist(a, b))
    out, j = [], 0
    for k in range(n + 1):
        s = run[-1] * k / n
        while j < len(run) - 2 and run[j + 1] < s: j += 1
        t = (s - run[j]) / max(run[j + 1] - run[j], 1e-9)
        out.append(tuple(a + (b - a) * t for a, b in zip(fine[j], fine[j + 1])))
    return out


class Car:
    def __init__(self, name, spec):
        self.name, self.s, self.L = name, spec, spec['L']
        self.bm = bmesh.new()
        self.smooth = not spec.get('sharp')
        self.body()

    def material_slots(self, me):
        for k in ORDER:
            m = bpy.data.materials.get(k)
            if not m:
                m = bpy.data.materials.new(k)
                m.use_nodes = True
                b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
                c, r, metal = MATS[k]
                b.inputs['Base Color'].default_value = (*c, 1)
                b.inputs['Roughness'].default_value = r
                b.inputs['Metallic'].default_value = metal
            me.materials.append(m)

    def section(self, l):
        s, L = self.s, self.L
        f = lambda k, x: curve(s[k], x, self.smooth or k == 'W')
        H, S, W, B = f('H', l), f('S', l), f('W', l), f('B', l)
        shift = s.get('bow', 0.13) * math.cos(math.pi * l / L)
        Hr = f('H', min(max(l - shift, 0), L)) - s.get('crown', 0.035)
        if l < 0.35 or l > L - 0.3: Hr = min(Hr, H - 0.01)
        g = min(s['g'], 0.72 * W)
        lerp = lambda a, b, t: a + (b - a) * t
        pts = [(0, H), (0.55 * g, H - 0.3 * (H - Hr) if Hr < H else H), (g, Hr), (lerp(g, 0.93 * W, 0.55), lerp(Hr, S, 0.5) + 0.012),
               (0.93 * W, S + 0.006), (0.985 * W, S - 0.05), (W, lerp(B, S, 0.58)), (0.982 * W, lerp(B, S, 0.2)), (0.93 * W, B), (0.55 * W, B), (0, B)]
        out = []
        for i in range(len(pts) - 1):
            p = [pts[max(i - 1, 0)], pts[i], pts[i + 1], pts[min(i + 2, len(pts) - 1)]]
            if i == 0: p[0] = (-pts[1][0], pts[1][1])
            n = 1 if i > 7 else 4 if i < 7 else 2
            for k in range(n):
                t = k / n
                if self.smooth: out.append(tuple(0.5 * (2*b + (c - a)*t + (2*a - 5*b + 4*c - d)*t*t + (3*b - a - 3*c + d)*t**3) for a, b, c, d in zip(*p)))
                else: out.append(tuple(b + (c - b) * t for b, c in zip(p[1], p[2])))
        out.append(pts[-1])
        return out

    def body(self):
        N, L = self.s.get('rings', 76), self.L
        bm = bmesh.new()
        rings = []
        for i in range(N + 1):
            t = i / N
            l = L * (0.45 * t + 0.55 * (0.5 - 0.5 * math.cos(math.pi * t)))
            half = self.section(l)
            ring = [bm.verts.new((x, l - L / 2, z)) for x, z in half]
            ring += [bm.verts.new((-x, l - L / 2, z)) for x, z in half[-2:0:-1]]
            rings.append(ring)
        n = len(rings[0])
        for a, b in zip(rings, rings[1:]):
            for k in range(n): bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
        bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        me = bpy.data.meshes.new(self.name)
        bm.to_mesh(me); bm.free()
        self.material_slots(me)
        ob = bpy.data.objects.new(self.name, me)
        bpy.context.scene.collection.objects.link(ob)
        # Wheel arches
        cm = bmesh.new()
        for (l, r) in self.s['axles']:
            W = curve(self.s['W'], l)
            for sx in (-1, 1):
                bmesh.ops.create_cone(cm, cap_ends=True, segments=48, radius1=r + 0.045, radius2=r + 0.045, depth=0.62,
                    matrix=Matrix.Translation((sx * (W - 0.05), l - L / 2, r + 0.012)) @ Matrix.Rotation(math.pi / 2, 4, 'Y'))
        for f in cm.faces: f.material_index = ORDER.index('dark')
        cme = bpy.data.meshes.new('cut'); cm.to_mesh(cme); cm.free()
        self.material_slots(cme)
        cut = bpy.data.objects.new('cut', cme); bpy.context.scene.collection.objects.link(cut)
        mod = ob.modifiers.new('arches', 'BOOLEAN'); mod.operation = 'DIFFERENCE'; mod.solver = 'EXACT'; mod.object = cut
        dg = bpy.context.evaluated_depsgraph_get()
        cutme = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
        ob.modifiers.clear(); bpy.data.objects.remove(cut)
        self.bm.from_mesh(cutme)
        ob.data = cutme
        self.ob = ob
        self.tree = BVHTree.FromBMesh(self.bm)

    def hit(self, view, a, b):
        L = self.L
        o, d = {'side': ((3, a - L / 2, b), (-1, 0, 0)), 'front': ((a, -5, b), (0, 1, 0)), 'back': ((a, 5, b), (0, -1, 0)), 'top': ((a, b - L / 2, 4), (0, 0, -1))}[view]
        p, n, _, _ = self.tree.ray_cast(Vector(o), Vector(d))
        return (p, n) if p else None

    def patch(self, view, lo, hi, mat, nu=16, nv=5, off=0.005, both=None, smooth=True):
        """A panel that hugs the body, spanned between two curves drawn in a flat view."""
        A, Z = path(lo, nu, smooth), path(hi, nu, smooth)
        both = (view != 'top' and min(p[0] for p in lo) > 0) if both is None else both
        if view == 'side': both = True
        if view in ('front', 'back'): nv *= 2
        toward = Vector({'side': (1, 0, 0), 'front': (0, -1, 0), 'back': (0, 1, 0), 'top': (0, 0, 1)}[view])
        for sx in ((1, -1) if both else (1,)):
            grid = []
            for i in range(nu + 1):
                col = []
                for j in range(nv + 1):
                    t = j / nv
                    h = self.hit(view, A[i][0] + (Z[i][0] - A[i][0]) * t, A[i][1] + (Z[i][1] - A[i][1]) * t)
                    if h:
                        p = h[0] + (h[1] + toward) * off
                        col.append((self.bm.verts.new((p.x * sx, p.y, p.z)), Vector((h[1].x * sx, h[1].y, h[1].z))))
                    else: col.append(None)
                grid.append(col)
            for i in range(nu):
                for j in range(nv):
                    q = [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]]
                    if None in q: continue
                    f = self.bm.faces.new([v[0] for v in q])
                    f.normal_update()
                    if f.normal.dot(q[0][1] + q[2][1]) < 0: f.normal_flip()
                    f.material_index = ORDER.index(mat); f.smooth = True

    def line(self, view, pts, w, mat, off=0.007, n=24, smooth=True, both=None):
        c = path(pts, n, smooth)
        lo, hi = [], []
        for i, p in enumerate(c):
            a, b = c[max(i - 1, 0)], c[min(i + 1, n)]
            d = math.dist(a, b) or 1
            nx, ny = -(b[1] - a[1]) / d, (b[0] - a[0]) / d
            lo.append((p[0] - nx * w / 2, p[1] - ny * w / 2)); hi.append((p[0] + nx * w / 2, p[1] + ny * w / 2))
        if both is None: both = view == 'side' or min(p[0] for p in pts) > 0
        self.patch(view, lo, hi, mat, n, 1, off, both, False)

    def disc(self, view, x, z, r, mat, off=0.008):
        a = [(x + r * math.cos(t * math.pi / 10), z - r * math.sin(t * math.pi / 10)) for t in range(10, -1, -1)]
        b = [(p[0], 2 * z - p[1]) for p in a]
        self.patch(view, a, b, mat, 14, 4, off, True)

    def lathe(self, prof, mat, cx, cy, cz, sx, seg=40):
        seg = seg * self.s.get('rings', 76) // 76
        rings = [[self.bm.verts.new((cx + sx * o, cy + r * math.cos(2 * math.pi * k / seg), cz + r * math.sin(2 * math.pi * k / seg))) for k in range(seg)] for o, r in prof]
        for a, b in zip(rings, rings[1:]):
            for k in range(seg):
                q = (a[k], a[(k + 1) % seg], b[(k + 1) % seg], b[k])
                f = self.bm.faces.new(q if sx < 0 else q[::-1])
                f.material_index = ORDER.index(mat); f.smooth = True

    def prism(self, pts, mat):
        """Eight corners: 0-3 inner ring, 4-7 outer ring."""
        v = [self.bm.verts.new(p) for p in pts]
        fs = [self.bm.faces.new([v[i] for i in q]) for q in ((0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0))]
        bmesh.ops.recalc_face_normals(self.bm, faces=fs)
        for f in fs: f.material_index = ORDER.index(mat)

    def box(self, x0, x1, l0, l1, z0, z1, mat, rise=0.0):
        y0, y1 = l0 - self.L / 2, l1 - self.L / 2
        self.prism([(x0, y0, z0), (x1, y0, z0), (x1, y1, z0 + rise), (x0, y1, z0 + rise), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1 + rise), (x0, y1, z1 + rise)], mat)

    def wheels(self, spokes, twin, alloy='metal', width=0.24):
        for l, r in self.s['axles']:
            W = curve(self.s['W'], l)
            for sx in (-1, 1):
                w = width / 2
                cx, cy, cz = sx * (W - w - 0.012), l - self.L / 2, r
                self.lathe([(-w, 0.6*r), (-w, 0.92*r), (-w + 0.03, r), (w - 0.035, r), (w - 0.008, 0.95*r), (w, 0.88*r), (w - 0.004, 0.77*r), (w - 0.02, 0.755*r)], 'dark', cx, cy, cz, sx)
                self.lathe([(w - 0.02, 0.757*r), (w - 0.004, 0.745*r), (w - 0.012, 0.715*r), (w - 0.05, 0.69*r), (-w + 0.03, 0.66*r)], alloy, cx, cy, cz, sx)
                self.lathe([(-w + 0.05, 0.68*r), (-w + 0.05, 0.001)], 'dark', cx, cy, cz, sx, 24)
                self.lathe([(-0.01, 0.5*r), (0.0, 0.5*r), (0.0, 0.16*r)], 'metal', cx, cy, cz, sx, 32)
                self.lathe([(w - 0.06, 0.17*r), (w - 0.032, 0.15*r), (w - 0.026, 0.09*r), (w - 0.026, 0.001)], alloy, cx, cy, cz, sx, 20)
                # Caliper
                for a in (0.55, 0.85, 1.15):
                    c = [(o, rr, a + da) for o in (-0.03, 0.035) for rr, da in ((0.34*r, 0), (0.54*r, 0), (0.54*r, 0.3), (0.34*r, 0.3))]
                    self.prism([(cx + sx * o, cy + rr * math.cos(t), cz + rr * math.sin(t)) for o, rr, t in c], 'tail')
                for k in range(spokes):
                    base = 2 * math.pi * k / spokes + 0.3
                    for t0, t1 in (((-twin * 0.35, -twin), (twin * 0.35, twin)) if twin else ((0, 0),)):
                        def pt(rr, ang, side, hw, o):
                            t = base + ang
                            y, z = rr * math.cos(t) - side * hw * math.sin(t), rr * math.sin(t) + side * hw * math.cos(t)
                            return (cx + sx * o, cy + y, cz + z)
                        h0, h1 = (0.022, 0.013) if twin else (0.032, 0.022)
                        ri, ro = 0.1 * r, 0.725 * r
                        self.prism([pt(ri, t0, -1, h0, w - 0.075), pt(ri, t0, 1, h0, w - 0.075), pt(ro, t1, 1, h1, w - 0.05), pt(ro, t1, -1, h1, w - 0.05),
                                    pt(ri, t0, -1, h0 * 0.7, w - 0.034), pt(ri, t0, 1, h0 * 0.7, w - 0.034), pt(ro, t1, 1, h1 * 0.7, w - 0.012), pt(ro, t1, -1, h1 * 0.7, w - 0.012)], alloy)

    def mirror(self, l, z, reach, size=(0.105, 0.06, 0.062), mat='paint'):
        W = curve(self.s['W'], l)
        for sx in (-1, 1):
            g = bmesh.ops.create_uvsphere(self.bm, u_segments=16, v_segments=10, radius=1, matrix=Matrix.Translation((sx * (W + reach), l - self.L / 2, z)) @ Matrix.Diagonal((*size, 1)))
            for v in g['verts']:
                if v.co.y > l - self.L / 2 + size[1] * 0.45: v.co.y = l - self.L / 2 + size[1] * 0.45
                for f in v.link_faces: f.material_index = ORDER.index(mat); f.smooth = True
            x0, x1 = sorted((sx * (W * 0.86), sx * (W + reach)))
            self.box(x0, x1, l - 0.02, l + 0.025, z - 0.05, z - 0.03, 'dark')

    def finish(self):
        bmesh.ops.triangulate(self.bm, faces=[f for f in self.bm.faces if len(f.verts) > 4])
        me = self.ob.data
        for f in self.bm.faces: f.smooth = True
        self.bm.to_mesh(me); self.bm.free()
        me.set_sharp_from_angle(angle=math.radians(24 if self.s.get('sharp') else 38))
        me.update()
        return self.ob


def saloon():
    c = Car('saloon', dict(L=4.95, g=0.60, bow=0.15, axles=[(0.87, 0.362), (3.86, 0.362)],
        H=[(0, .66), (.04, .745), (.2, .825), (.75, .92), (1.42, .985), (2.12, 1.365), (2.62, 1.455), (3.2, 1.44), (3.8, 1.29), (4.36, 1.095), (4.78, 1.06), (4.9, 1.04), (4.95, 1.0)],
        S=[(0, .62), (.1, .72), (.5, .83), (1.3, .9), (2.5, .93), (3.8, .965), (4.6, .965), (4.86, .95), (4.95, .93)],
        W=[(0, .60), (.06, .74), (.2, .855), (.5, .915), (.9, .94), (1.7, .925), (3.0, .925), (3.86, .945), (4.4, .92), (4.72, .885), (4.88, .85), (4.95, .81)],
        B=[(0, .30), (.1, .20), (.5, .165), (2.4, .17), (4.3, .18), (4.8, .26), (4.95, .38)]))
    c.patch('side', [(1.86, 1.0), (2.4, .995), (3.1, 1.005), (3.7, 1.03), (3.98, 1.055)], [(1.86, 1.02), (2.2, 1.21), (2.62, 1.345), (3.1, 1.37), (3.62, 1.285), (3.98, 1.15)], 'glass', 30, 6)
    c.line('side', [(1.84, 1.02), (2.2, 1.222), (2.62, 1.36), (3.1, 1.385), (3.62, 1.3), (3.99, 1.155)], .02, 'metal', n=34)
    c.line('side', [(1.84, .99), (2.4, .985), (3.1, .995), (3.7, 1.02), (3.99, 1.045)], .018, 'metal', n=30)
    c.line('side', [(2.98, 1.0), (3.03, 1.365)], .055, 'dark', .009, 8)
    c.patch('top', [(-.73, 1.80), (-.4, 1.60), (0, 1.52), (.4, 1.60), (.73, 1.80)], [(-.52, 2.31), (-.3, 2.23), (0, 2.2), (.3, 2.23), (.52, 2.31)], 'glass', 24, 8)
    c.patch('top', [(-.50, 3.56), (0, 3.66), (.50, 3.56)], [(-.66, 4.12), (0, 4.29), (.66, 4.12)], 'glass', 20, 8)
    c.patch('top', [(-.40, 2.46), (0, 2.43), (.40, 2.46)], [(-.40, 3.2), (0, 3.23), (.40, 3.2)], 'glass', 12, 8, .004)
    for l in (1.74, 2.99): c.line('side', [(l + (.06 if l < 2 else 0), .30), (l - .02, .6), (l, .985)], .009, 'dark', .004, 14)
    c.line('side', [(3.42, .30), (3.5, .5), (3.68, .74), (3.86, 1.03)], .009, 'dark', .004, 18)
    c.line('side', [(1.8, .29), (3.42, .29)], .009, 'dark', .004, 20)
    c.line('side', [(.95, .80), (2.0, .825), (3.2, .845), (4.5, .85)], .007, 'metal', .003, 40)
    for l in (2.62, 3.36): c.line('side', [(l, .885), (l + .2, .89)], .026, 'metal', .02, 8)
    c.line('top', [(-.78, 1.62), (-.4, 1.47), (0, 1.42), (.4, 1.47), (.78, 1.62)], .012, 'dark', .004, 24)
    for x in (-1, 1): c.line('top', [(x * .60, .28), (x * .72, .8), (x * .78, 1.6)], .008, 'dark', .004, 22, both=False)
    c.patch('front', [(-.36, .36), (0, .35), (.36, .36)], [(-.45, .69), (0, .71), (.45, .69)], 'dark', 24, 8)
    for z, x in ((.415, .378), (.47, .394), (.525, .41), (.58, .425), (.635, .438)): c.line('front', [(-x, z), (0, z + .006), (x, z)], .011, 'metal', .012, 24, both=False)
    c.line('front', [(-.36, .36), (-.45, .69), (0, .713), (.45, .69), (.36, .36), (0, .348), (-.36, .36)], .02, 'metal', .013, 70, False, False)
    c.patch('front', [(.50, .22), (.66, .215), (.80, .25)], [(.48, .33), (.66, .345), (.81, .37)], 'dark', 14, 5)
    c.line('front', [(-.42, .245), (0, .24), (.42, .245)], .05, 'dark', .006, 20, both=False)
    c.patch('front', [(.50, .645), (.68, .64), (.885, .70)], [(.51, .72), (.69, .755), (.875, .80)], 'glass', 18, 5)
    c.line('front', [(.52, .712), (.69, .745), (.865, .787)], .015, 'lamp', .012, 16)
    for x, z in ((.60, .682), (.73, .70)): c.disc('front', x, z, .03, 'lamp', .012)
    c.patch('back', [(.36, .82), (.6, .81), (.87, .835)], [(.36, .875), (.6, .905), (.86, .925)], 'tail', 16, 5)
    c.line('back', [(-.36, .885), (0, .888), (.36, .885)], .014, 'metal', both=False)
    c.patch('back', [(-.27, .60), (.27, .60)], [(-.27, .71), (.27, .71)], 'lamp', 8, 3, .008)
    c.patch('back', [(-.72, .27), (0, .26), (.72, .27)], [(-.74, .41), (0, .42), (.74, .41)], 'dark', 24, 4)
    c.patch('back', [(.44, .30), (.66, .305)], [(.44, .37), (.66, .375)], 'metal', 8, 3, .014)
    c.line('back', [(-.80, .76), (0, .74), (.80, .76)], .008, 'dark', .004, both=False)
    c.mirror(2.0, 1.03, .085)
    c.wheels(10, .0, 'metal', .235)
    return c.finish()


def wedge():
    c = Car('wedge', dict(L=4.62, g=0.50, bow=0.2, crown=.03, sharp=True, axles=[(0.98, 0.338), (3.62, 0.358)],
        H=[(0, .40), (.05, .455), (.5, .60), (1.18, .755), (2.05, 1.095), (2.42, 1.145), (2.8, 1.12), (3.7, .955), (4.3, .895), (4.56, .87), (4.62, .84)],
        S=[(0, .38), (.35, .575), (.9, .755), (1.4, .72), (2.3, .725), (2.95, .83), (3.65, .885), (4.35, .855), (4.62, .81)],
        W=[(0, .60), (.08, .80), (.3, .925), (.95, .985), (1.6, .93), (2.4, .925), (3.1, .99), (3.65, 1.015), (4.2, .985), (4.5, .95), (4.62, .91)],
        B=[(0, .17), (.12, .12), (1, .11), (3.8, .12), (4.4, .22), (4.62, .36)]))
    c.patch('side', [(1.62, .795), (2.2, .79), (2.78, .83)], [(1.64, .815), (2.08, 1.0), (2.42, 1.06), (2.78, .97)], 'glass', 24, 6, smooth=False)
    c.patch('top', [(-.74, 1.60), (-.38, 1.33), (0, 1.25), (.38, 1.33), (.74, 1.60)], [(-.45, 2.22), (0, 2.1), (.45, 2.22)], 'glass', 24, 8, smooth=False)
    for k in range(5):
        l = 2.96 + k * .19
        c.patch('top', [(-.40 + k * .02, l + .05), (0, l), (.40 - k * .02, l + .05)], [(-.40 + k * .02, l + .15), (0, l + .11), (.40 - k * .02, l + .15)], 'dark', 14, 2, smooth=False)
    c.patch('side', [(2.62, .30), (2.86, .74)], [(3.06, .42), (3.10, .80)], 'dark', 10, 6, smooth=False)
    c.line('side', [(1.62, .24), (1.5, .5), (1.62, .78)], .01, 'dark', .004, smooth=False)
    c.line('side', [(1.62, .24), (2.6, .27), (2.84, .76)], .01, 'dark', .004, smooth=False)
    c.line('side', [(1.45, .165), (3.15, .19)], .07, 'dark', .006, smooth=False)
    c.line('side', [(1.3, .56), (2.0, .52), (2.7, .60)], .008, 'dark', .003, smooth=False)
    for x in (-1, 1):
        c.line('top', [(x * .10, .12), (x * .30, .7), (x * .52, 1.35)], .01, 'dark', .004, smooth=False, both=False)
    c.patch('front', [(.24, .165), (.56, .15), (.90, .20)], [(.34, .29), (.60, .345), (.92, .40)], 'dark', 16, 6, smooth=False)
    c.line('front', [(.40, .18), (.60, .335)], .018, 'paint', .02, 8, False)
    c.line('front', [(-.84, .135), (0, .125), (.84, .135)], .03, 'dark', .012, 30, False, False)
    c.patch('front', [(.50, .485), (.70, .475), (.90, .54)], [(.55, .525), (.72, .56), (.90, .635)], 'glass', 14, 5, smooth=False)
    c.line('front', [(.55, .50), (.70, .515), (.87, .585)], .014, 'lamp', .012, 14, False)
    c.line('front', [(.70, .515), (.80, .515)], .012, 'lamp', .012, 6, False)
    c.line('front', [(.70, .515), (.80, .595)], .012, 'lamp', .012, 6, False)
    c.patch('back', [(-.90, .33), (0, .31), (.90, .33)], [(-.86, .60), (0, .57), (.86, .60)], 'dark', 28, 6, smooth=False)
    c.patch('back', [(.36, .635), (.88, .65)], [(.40, .75), (.88, .77)], 'dark', 12, 4, smooth=False)
    c.line('back', [(.42, .69), (.62, .70), (.86, .745)], .02, 'tail', .014, 12, False)
    c.line('back', [(.62, .70), (.86, .672)], .016, 'tail', .014, 8, False)
    c.patch('back', [(-.23, .62), (.23, .62)], [(-.23, .72), (.23, .72)], 'lamp', 8, 3, .008)
    for x in (.13,): c.disc('back', x, .44, .075, 'metal', .02)
    for x in (.13,): c.disc('back', x, .44, .055, 'dark', .024)
    for x in (-.6, -.3, 0, .3, .6): c.box(x - .008, x + .008, 4.3, 4.66, .17, .30, 'dark', .12)
    c.box(-.90, .90, 4.34, 4.62, .99, 1.008, 'paint', .035)
    for x in (-.55, .55): c.box(x - .015, x + .015, 4.36, 4.5, .84, .995, 'dark')
    c.mirror(1.72, .93, .12, (.12, .055, .045), 'dark')
    c.wheels(5, .2, 'dark', .27)
    return c.finish()


def supercar():
    c = Car('supercar', dict(L=4.6, g=0.51, bow=0.2, axles=[(1.0, 0.343), (3.64, 0.355)],
        H=[(0, .40), (.05, .475), (.4, .62), (.95, .755), (1.3, .835), (2.05, 1.14), (2.45, 1.2), (2.9, 1.17), (3.6, 1.0), (4.15, .925), (4.48, .905), (4.56, .885), (4.6, .86)],
        S=[(0, .39), (.3, .60), (.95, .81), (1.45, .775), (2.2, .735), (2.9, .83), (3.6, .915), (4.2, .89), (4.5, .86), (4.6, .83)],
        W=[(0, .56), (.06, .74), (.25, .89), (.95, .98), (1.55, .925), (2.3, .905), (3.0, .96), (3.64, .995), (4.2, .955), (4.48, .91), (4.6, .86)],
        B=[(0, .19), (.1, .13), (.6, .115), (3.8, .125), (4.4, .24), (4.6, .38)]))
    c.patch('side', [(1.68, .845), (2.2, .82), (2.7, .86), (3.02, .925)], [(1.68, .865), (2.02, 1.03), (2.42, 1.115), (2.76, 1.07), (3.02, .945)], 'glass', 26, 6)
    c.patch('top', [(-.74, 1.68), (-.4, 1.45), (0, 1.37), (.4, 1.45), (.74, 1.68)], [(-.45, 2.24), (0, 2.13), (.45, 2.24)], 'glass', 24, 8)
    c.patch('top', [(-.36, 2.86), (0, 2.82), (.36, 2.86)], [(-.44, 3.62), (0, 3.7), (.44, 3.62)], 'glass', 18, 8)
    for l in (3.76, 3.86, 3.96): c.line('top', [(-.40, l - .03), (0, l), (.40, l - .03)], .035, 'dark', .005, 16, both=False)
    c.patch('side', [(2.70, .42), (2.82, .62), (2.98, .80)], [(3.10, .46), (3.12, .66), (3.14, .815)], 'dark', 12, 6)
    c.line('side', [(1.66, .22), (1.56, .5), (1.67, .83)], .009, 'dark', .004)
    c.line('side', [(1.66, .22), (2.55, .24), (2.72, .48), (2.94, .87)], .009, 'dark', .004, 26)
    c.line('side', [(1.45, .175), (3.18, .18)], .05, 'dark', .006)
    c.line('side', [(2.55, .72), (2.70, .735)], .02, 'metal', .015, 6)
    for x in (-1, 1): c.line('top', [(x * .42, .28), (x * .66, .8), (x * .72, 1.5)], .008, 'dark', .004, both=False)
    for x in (-1, 1): c.patch('top', [(x * .16, .60), (x * .30, .98)], [(x * .30, .56), (x * .44, .96)], 'dark', 10, 3, both=False)
    c.patch('front', [(-.62, .185), (0, .175), (.62, .185)], [(-.52, .30), (0, .275), (.52, .30)], 'dark', 28, 5)
    c.patch('front', [(.68, .20), (.86, .25)], [(.66, .33), (.87, .40)], 'dark', 10, 4)
    c.line('front', [(-.70, .135), (0, .13), (.70, .135)], .025, 'dark', .014, 30, both=False)
    c.patch('front', [(.56, .505), (.72, .53), (.90, .63)], [(.60, .57), (.75, .645), (.905, .745)], 'glass', 16, 5)
    c.line('front', [(.585, .55), (.74, .62), (.895, .72)], .014, 'lamp', .012, 14)
    for x, z in ((.69, .565), (.79, .62)): c.disc('front', x, z, .026, 'lamp', .012)
    c.patch('back', [(-.80, .30), (0, .28), (.80, .30)], [(-.82, .50), (0, .48), (.82, .50)], 'dark', 28, 5)
    c.line('back', [(-.72, .715), (0, .705), (.72, .715)], .07, 'dark', .006, 28, both=False)
    for x in (.50, .675):
        c.disc('back', x, .715, .073, 'metal', .010); c.disc('back', x, .715, .062, 'tail', .016)
    c.patch('back', [(-.24, .54), (.24, .54)], [(-.24, .64), (.24, .64)], 'lamp', 8, 3, .008)
    for x in (.55,): c.disc('back', x, .40, .062, 'metal', .02); c.disc('back', x, .40, .046, 'dark', .026)
    for x in (-.42, -.14, .14, .42): c.box(x - .008, x + .008, 4.25, 4.63, .18, .31, 'dark', .12)
    c.line('back', [(-.8, .86), (0, .85), (.8, .86)], .012, 'dark', .006, both=False)
    c.mirror(1.78, .97, .11, (.115, .058, .05))
    c.wheels(5, .16, 'metal', .265)
    return c.finish()


def hatch():
    c = Car('hatch', dict(L=3.86, g=0.56, bow=0.12, rings=44, axles=[(0.74, 0.302), (3.2, 0.302)],
        H=[(0, .56), (.05, .69), (.25, .82), (.65, .94), (1.0, 1.0), (1.62, 1.38), (2.05, 1.495), (2.7, 1.5), (3.25, 1.43), (3.62, 1.14), (3.8, .98), (3.86, .93)],
        S=[(0, .53), (.12, .66), (.45, .80), (1.0, .895), (2, .93), (3.1, .965), (3.6, .96), (3.86, .90)],
        W=[(0, .56), (.06, .69), (.2, .785), (.7, .85), (1.4, .835), (2.6, .835), (3.2, .85), (3.6, .81), (3.79, .78), (3.86, .74)],
        B=[(0, .29), (.1, .20), (.5, .175), (3.4, .19), (3.72, .27), (3.86, .38)]))
    c.patch('side', [(1.40, 1.0), (2.2, .99), (3.3, 1.05)], [(1.40, 1.02), (1.75, 1.25), (2.15, 1.385), (2.7, 1.405), (3.3, 1.2)], 'glass', 26, 6)
    c.line('side', [(2.24, 1.0), (2.26, 1.395)], .055, 'dark', .009, 8)
    c.line('side', [(2.92, 1.03), (3.0, 1.34)], .045, 'dark', .009, 8)
    c.patch('top', [(-.66, 1.32), (0, 1.09), (.66, 1.32)], [(-.48, 1.80), (0, 1.70), (.48, 1.80)], 'glass', 20, 7)
    c.patch('top', [(-.50, 3.24), (0, 3.30), (.50, 3.24)], [(-.58, 3.55), (0, 3.62), (.58, 3.55)], 'glass', 16, 6)
    c.line('side', [(1.32, .30), (1.26, .6), (1.36, .99)], .009, 'dark', .004)
    c.line('side', [(2.25, .30), (2.25, .99)], .009, 'dark', .004)
    c.line('side', [(2.78, .30), (2.88, .6), (3.08, 1.02)], .009, 'dark', .004)
    for l in (1.95, 2.66): c.line('side', [(l, .87), (l + .17, .875)], .026, 'paint', .02, 8)
    c.patch('front', [(-.50, .27), (0, .25), (.50, .27)], [(-.44, .47), (0, .46), (.44, .47)], 'dark', 20, 5)
    c.line('front', [(-.46, .60), (0, .58), (.46, .60)], .05, 'dark', .006, 20, both=False)
    c.line('front', [(-.46, .60), (0, .58), (.46, .60)], .014, 'metal', .012, 20, both=False)
    c.patch('front', [(.48, .575), (.62, .58), (.80, .68)], [(.48, .655), (.63, .705), (.79, .775)], 'glass', 14, 5)
    c.disc('front', .60, .64, .034, 'lamp', .012)
    c.patch('back', [(.52, .76), (.76, .77)], [(.54, .92), (.77, .95)], 'tail', 10, 5)
    c.patch('back', [(-.25, .60), (.25, .60)], [(-.25, .70), (.25, .70)], 'lamp', 8, 3, .008)
    c.patch('back', [(-.66, .29), (0, .28), (.66, .29)], [(-.68, .42), (0, .42), (.68, .42)], 'dark', 20, 4)
    c.mirror(1.5, 1.03, .08, (.09, .055, .06))
    c.wheels(5, .13, 'metal', .19)
    return c.finish()


for o in list(bpy.data.objects): bpy.data.objects.remove(o)
for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)
for i, make in enumerate((saloon, wedge, supercar, hatch)):
    ob = make()
    ob.location.x = i * 3.2
    print(ob.name, sum(len(p.vertices) - 2 for p in ob.data.polygons), [round(d, 2) for d in ob.dimensions])
