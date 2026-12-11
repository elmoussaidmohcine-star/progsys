# Bake Microsoft Rocketbox animals (MIT) to the game's vertex-coloured format (js/animals.js).
# usage: python animals_rocketbox.py <rocketbox>/Assets/Animals out.js
# Each mesh is subdivided once and the colour texture is sampled at every vertex; alpha-tested faces are dropped.
import bpy, bmesh, sys, os, json, base64, struct
import numpy as np
from mathutils import Vector
SRC, OUT = sys.argv[-2], sys.argv[-1]
ANIMALS = {'horse': ('Horse_Brown_01', 'horse_brown_color.tga', 1.0), 'camel': ('Camel_OneHump_01', 'dromedar_color.tga', 1.0), 'donkey': ('Donkey_Grey_01', 'donkey_gray_color.tga', 1.0)}
out = {}
for key, (folder, texname, scale) in ANIMALS.items():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    bpy.ops.import_scene.fbx(filepath=os.path.join(SRC, folder, 'Export', folder + '.fbx'))
    ob = [o for o in bpy.data.objects if o.type == 'MESH'][0]
    img = bpy.data.images.load(os.path.join(SRC, folder, 'Textures', texname)); W, H = img.size
    px = np.array(img.pixels[:], dtype=np.float32).reshape(H, W, 4)
    me = ob.data; mw = ob.matrix_world.copy()
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=1, use_grid_fill=True); bmesh.ops.triangulate(bm, faces=bm.faces)
    uvl = bm.loops.layers.uv.active
    def tex(uv):
        x = int((uv.x % 1.0) * (W - 1)); y = int((uv.y % 1.0) * (H - 1)); return px[y, x]
    # drop faces that are mostly transparent
    dead = [f for f in bm.faces if tex(sum((l[uvl].uv for l in f.loops), Vector((0, 0))) / 3)[3] < 0.35]
    bmesh.ops.delete(bm, geom=dead, context='FACES')
    bm.verts.ensure_lookup_table(); bm.normal_update()
    vs = list(bm.verts); n = len(vs); col = np.zeros((n, 3), np.float32); cnt = np.zeros(n, np.float32)
    for f in bm.faces:
        for l in f.loops:
            c = tex(l[uvl].uv); col[l.vert.index] += c[:3]; cnt[l.vert.index] += 1
    col /= np.maximum(cnt, 1)[:, None]
    co = [mw @ v.co for v in vs]; no = [(mw.to_3x3() @ v.normal).normalized() for v in vs]
    zmax = max(c.z for c in co); head = [c.y for c in co if c.z > zmax * 0.9]; sgn = 1.0 if sum(head) > 0 else -1.0
    zmin = min(c.z for c in co)
    # cheap ambient shading: belly and inner legs a little darker
    pos = []; nor = []; cc = []
    for c, nn, k in zip(co, no, col):
        pos += [sgn * c.x * scale, (c.z - zmin) * scale, sgn * c.y * scale]; nor += [sgn * nn.x, nn.z, sgn * nn.y]
        sh = 0.86 + 0.14 * max(-0.4, min(1.0, nn.z + 0.6)); cc += [min(1.0, float(v) * sh) for v in k]
    idx = []
    for f in bm.faces:
        a, b, c = [v.index for v in f.verts]; idx += ([a, c, b] if sgn > 0 else [a, c, b])
    assert n < 65536
    raw = struct.pack('<II', n, len(idx)) + struct.pack('<%df' % len(pos), *pos) + struct.pack('<%db' % len(nor), *[int(max(-1, min(1, x)) * 127) for x in nor]) + struct.pack('<%dB' % len(cc), *[int(x * 255) for x in cc]) + struct.pack('<%dH' % len(idx), *idx)
    out[key] = base64.b64encode(raw).decode(); print(key, n, 'verts', len(idx) // 3, 'tris', 'head sign', sgn, 'height', round(zmax - zmin, 2), 'dropped', len(dead)); bm.free()
open(OUT, 'w').write('// ZENQA — animals baked from Microsoft Rocketbox (MIT) by tools/animals_rocketbox.py. Format: u32 nVerts, u32 nIdx, f32 pos, i8 normal, u8 colour, u16 index.\nwindow.G_ANIMALS = ' + json.dumps(out) + ';\n')
