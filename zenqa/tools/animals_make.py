# Sculpt a horse and a dromedary from metaballs, colour them by region, export for the game.
import bpy, bmesh, math, json, base64, struct, sys, random
from mathutils import Vector, noise
OUT = sys.argv[-1]
K = 1.72   # metaball radius -> visible radius compensation

def chain(mb, pts, side=0.0, step=0.5):
    # pts: (f, u, r[, s]) ; forward, up, radius, optional side offset
    for a, b in zip(pts, pts[1:]):
        fa, ua, ra = a[:3]; fb, ub, rb = b[:3]; sa = a[3] if len(a) > 3 else side; sb = b[3] if len(b) > 3 else side
        d = math.dist((fa, ua, sa), (fb, ub, sb)); n = max(1, int(d / (min(ra, rb) * step)))
        for k in range(n + 1):
            t = k / n; e = mb.elements.new(type='BALL')
            e.co = (sa + (sb - sa) * t, fa + (fb - fa) * t, ua + (ub - ua) * t); e.radius = (ra + (rb - ra) * t) * K
def ball(mb, f, u, r, s=0.0, sx=1, sy=1, sz=1):
    e = mb.elements.new(type='ELLIPSOID'); e.co = (s, f, u); e.radius = r * K; e.size_x = sx; e.size_y = sy; e.size_z = sz

def build(name, fn, tris):
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    mb = bpy.data.metaballs.new(name); mb.resolution = 0.022; mb.threshold = 0.6
    ob = bpy.data.objects.new(name, mb); bpy.context.scene.collection.objects.link(ob); fn(mb)
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); bpy.data.objects.remove(ob)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
    for _ in range(6): bmesh.ops.smooth_vert(bm, verts=bm.verts, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o2 = bpy.data.objects.new(name + 'm', me); bpy.context.scene.collection.objects.link(o2)
    m = o2.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tris / max(1, len(me.polygons)))
    dg = bpy.context.evaluated_depsgraph_get(); me2 = bpy.data.meshes.new_from_object(o2.evaluated_get(dg))
    me2.calc_loop_triangles() if hasattr(me2, 'calc_loop_triangles') else None
    return me2

def horse(mb):
    chain(mb, [(-0.62, 1.24, .27), (-0.2, 1.16, .32), (0.3, 1.14, .31), (0.56, 1.22, .25)])
    ball(mb, -0.62, 1.27, .25, .11); ball(mb, -0.62, 1.27, .25, -.11)             # croup
    ball(mb, 0.5, 1.2, .2, .12); ball(mb, 0.5, 1.2, .2, -.12)                     # shoulders
    ball(mb, 0.62, 1.05, .19)                                                     # chest
    chain(mb, [(0.6, 1.32, .2), (0.82, 1.62, .15), (0.98, 1.9, .115)])            # neck
    chain(mb, [(0.7, 1.52, .09), (0.86, 1.78, .075), (0.97, 2.0, .06)])           # crest / mane
    chain(mb, [(1.0, 1.93, .115), (1.18, 1.8, .095), (1.36, 1.64, .072)])         # head
    ball(mb, 1.12, 1.78, .08, .06); ball(mb, 1.12, 1.78, .08, -.06)               # jaw
    for s in (-1, 1):
        chain(mb, [(0.97, 2.02, .035, s * .07), (0.95, 2.14, .018, s * .085)], step=.4)      # ears
        fo = 0.03 * s
        chain(mb, [(0.5 + fo, 1.08, .115, s * .17), (0.5 + fo, 0.74, .068, s * .17), (0.49 + fo, 0.42, .043, s * .17), (0.5 + fo, 0.16, .05, s * .17), (0.53 + fo, 0.05, .062, s * .17)])
        chain(mb, [(-0.6 - fo, 1.1, .16, s * .19), (-0.5 - fo, 0.82, .1, s * .19), (-0.74 - fo, 0.56, .06, s * .19), (-0.72 - fo, 0.17, .046, s * .19), (-0.68 - fo, 0.05, .062, s * .19)])
    chain(mb, [(-0.86, 1.34, .055), (-0.98, 1.1, .075), (-1.0, 0.62, .055), (-0.98, 0.45, .03)])   # tail

def camel(mb):
    chain(mb, [(-0.66, 1.62, .3), (-0.15, 1.52, .4), (0.38, 1.5, .38), (0.64, 1.52, .3)])
    ball(mb, -0.64, 1.6, .28, .12); ball(mb, -0.64, 1.6, .28, -.12)
    ball(mb, 0.56, 1.5, .24, .14); ball(mb, 0.56, 1.5, .24, -.14)                 # shoulders
    ball(mb, 0.6, 1.24, .2)                                                       # chest callus
    chain(mb, [(-0.34, 1.86, .24), (-0.1, 2.16, .2), (0.12, 1.9, .22)])           # hump
    chain(mb, [(0.74, 1.5, .23), (1.02, 1.42, .18), (1.24, 1.62, .145), (1.35, 2.0, .12), (1.37, 2.38, .11)])   # neck
    chain(mb, [(1.37, 2.46, .125), (1.54, 2.44, .105), (1.72, 2.36, .085), (1.82, 2.3, .07)])   # head
    ball(mb, 1.5, 2.52, .07, .06); ball(mb, 1.5, 2.52, .07, -.06)                 # brow
    ball(mb, 1.78, 2.24, .062)                                                    # hanging lip
    for s in (-1, 1):
        chain(mb, [(1.3, 2.55, .035, s * .09), (1.26, 2.63, .02, s * .115)], step=.4)
        fo = 0.05 * s
        chain(mb, [(0.54 + fo, 1.36, .15, s * .21), (0.54 + fo, 0.98, .09, s * .21), (0.53 + fo, 0.86, .082, s * .21), (0.52 + fo, 0.5, .052, s * .21), (0.53 + fo, 0.15, .056, s * .21)])
        ball(mb, 0.58 + fo, 0.055, .1, s * .21, 1, 1.2, .55)
        chain(mb, [(-0.62 - fo, 1.44, .2, s * .21), (-0.5 - fo, 1.06, .115, s * .21), (-0.74 - fo, 0.66, .066, s * .21), (-0.68 - fo, 0.15, .054, s * .21)])
        ball(mb, -0.63 - fo, 0.055, .1, s * .21, 1, 1.2, .55)
    chain(mb, [(-0.94, 1.6, .045), (-1.03, 1.3, .032), (-1.04, 1.05, .045)])      # tail

def sm(a, b, x): t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def mix(a, b, t): return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))

def col_horse(p, n):
    s, f, u = p; coat = (0.36, 0.2, 0.1); dark = (0.07, 0.05, 0.04)
    c = mix(coat, (0.5, 0.3, 0.16), 0.5 + 0.5 * noise.noise(Vector((s * 3, f * 3, u * 3))))
    c = mix(c, dark, sm(0.55, 0.3, u) * 0.85)                       # dark stockings
    if u < 0.11: c = (0.05, 0.045, 0.04)                             # hooves
    if f < -0.84 and u < 1.42: c = dark                              # tail
    crest = u - (1.2 * (f - 0.6) + 1.42)                             # above the neck line
    if 0.62 < f < 1.02 and crest > 0.06 and abs(s) < 0.09: c = dark  # mane
    if f > 1.25: c = mix(c, (0.12, 0.09, 0.08), sm(1.25, 1.36, f))   # muzzle
    if f > 1.05 and abs(s) > 0.07 and 1.84 < u < 1.92 and f < 1.14: c = (0.02, 0.02, 0.02)   # eyes
    # harness: collar, girth, bridle
    lea = (0.09, 0.06, 0.04)
    if abs(f - (0.6 + (u - 1.2) * 0.25)) < 0.035 and u > 0.95 and f < 0.75: c = lea
    if abs(f - 0.18) < 0.03: c = lea
    if abs(f - 1.24) < 0.016 or (abs(f + u * 0.9 - 2.83) < 0.016 and f > 1.0): c = lea
    return c
def col_camel(p, n):
    s, f, u = p; coat = (0.72, 0.55, 0.34)
    c = mix(coat, (0.82, 0.67, 0.45), 0.5 + 0.5 * noise.noise(Vector((s * 2.5, f * 2.5, u * 2.5))))
    c = mix(c, (0.9, 0.8, 0.62), sm(0.3, -0.6, n[2]) * 0.5)          # paler belly
    if False: c = mix(c, (0.5, 0.35, 0.2), 0.6)   # hump top tuft
    if u < 0.1: c = (0.3, 0.24, 0.18)
    if f < -0.98 and u < 1.15: c = (0.25, 0.17, 0.1)
    if f > 1.66: c = mix(c, (0.35, 0.26, 0.2), sm(1.66, 1.8, f))
    if f > 1.46 and abs(s) > 0.085 and 2.47 < u < 2.55 and f < 1.56: c = (0.02, 0.02, 0.02)
    return c
def rug(p):   # saddle blanket on the camel: returns colour or None
    s, f, u = p; low = 1.5 + 0.3 * abs(s) / 0.4
    if -0.56 < f < 0.4 and u > low:
        if f < -0.47 or f > 0.31 or u < low + 0.09: return (0.83, 0.64, 0.18)     # gold border
        if abs(f + 0.08) < 0.1: return (0.9, 0.84, 0.7)                           # cream band
        return (0.6, 0.09, 0.08)
    return None

def export(me, colf, extra=None):
    me.calc_loop_triangles(); pos = []; nor = []; col = []; idx = []
    vs = me.vertices; vn = [v.normal.copy() for v in vs]; co = [v.co.copy() for v in vs]
    if extra:
        for i, v in enumerate(vs):
            if extra(tuple(co[i])): co[i] = co[i] + vn[i] * 0.03
    zmin = min(c.z for c in co)
    for i in range(len(vs)):
        p = co[i]; n = vn[i]; c = (extra and extra(tuple(vs[i].co))) or colf(tuple(vs[i].co), tuple(n))
        ao = 0.72 + 0.28 * sm(-0.9, 0.5, n.z)                         # soft under-shading
        pos += [p.x, p.z - zmin, p.y]; nor += [n.x, n.z, n.y]; col += [min(1, c[0] * ao), min(1, c[1] * ao), min(1, c[2] * ao)]
    for t in me.loop_triangles: a, b, c = t.vertices; idx += [a, c, b]     # handedness flips with the axis swap
    bb = [min(pos[k::3]) for k in range(3)] + [max(pos[k::3]) for k in range(3)]
    raw = struct.pack('<II', len(vs), len(idx)) + struct.pack('<%df' % len(pos), *pos) + struct.pack('<%db' % len(nor), *[int(max(-1, min(1, x)) * 127) for x in nor]) + struct.pack('<%dB' % len(col), *[int(x * 255) for x in col]) + struct.pack('<%dH' % len(idx), *idx)
    return base64.b64encode(raw).decode(), len(vs), len(idx) // 3, [round(x, 2) for x in bb]

out = {}
for name, fn, cf, ex in (('horse', horse, col_horse, None), ('camel', camel, col_camel, rug)):
    me = build(name, fn, 9000); d, nv, nt, bb = export(me, cf, ex); out[name] = d; print(name, 'verts', nv, 'tris', nt, 'bbox', bb)
open(OUT, 'w').write('// ZENQA — sculpted animals (generated by tools/animals_make.py with Blender). Format: u32 nVerts, u32 nIdx, f32 pos, i8 normal, u8 colour, u16 index.\nwindow.G_ANIMALS = ' + json.dumps(out) + ';\n')
