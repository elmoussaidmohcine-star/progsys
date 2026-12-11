import bpy, sys, os, json, math, numpy as np
from PIL import Image
src, name, out, target = sys.argv[-4], sys.argv[-3], sys.argv[-2], int(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=os.path.join(src, 'Export', name + '.fbx'))
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
meshes = [o for o in bpy.data.objects if o.type == 'MESH']
ob = max(meshes, key=lambda o: len(o.data.vertices))
for m in list(ob.modifiers): ob.modifiers.remove(m)
bpy.context.view_layer.objects.active = ob
ntri = sum(len(p.vertices) - 2 for p in ob.data.polygons)
if ntri > target:
    # protect the head: decimate the body harder than the face
    vg = ob.vertex_groups.new(name='__keep')
    headg = {g.index for g in ob.vertex_groups if g.name.startswith('Bip01') and ('Head' in g.name or any(k in g.name for k in ('Eye','Jaw','Lip','Mouth','Cheek','Nose','Masseter','Caninus','Tongue','Finger','Hand')))}
    for v in ob.data.vertices:
        w = sum(g.weight for g in v.groups if g.group in headg)
        vg.add([v.index], 1.0 if w > 0.5 else 0.0, 'REPLACE')
    md = ob.modifiers.new('d', 'DECIMATE'); md.ratio = target / ntri; md.vertex_group = '__keep'; md.invert_vertex_group = True; md.vertex_group_factor = 2.5
    md.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier='d')
me = ob.data; me.calc_loop_triangles()
MW = ob.matrix_world; N3 = MW.to_3x3().inverted().transposed()
def conv(v): return (v[0], v[2], -v[1])
GROUP = {}
def gidx(n):
    n = n.replace('Bip01 ', '')
    s = 1 if n.startswith('R ') else 0
    if 'UpperArm' in n: return 2 + s
    if 'Forearm' in n or 'Hand' in n or 'Finger' in n: return 4 + s
    if 'Thigh' in n: return 6 + s
    if 'Calf' in n or 'Foot' in n or 'Toe' in n: return 8 + s
    if n in ('Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck') or 'Clavicle' in n: return 0
    return 1
gmap = {g.index: gidx(g.name) for g in ob.vertex_groups if g.name.startswith('Bip01')}
VW = []
for v in me.vertices:
    w = [0.0] * 10
    for g in v.groups:
        if g.group in gmap: w[gmap[g.group]] += g.weight
    o = sorted(range(10), key=lambda i: -w[i])
    a, b = o[0], o[1]; t = w[a] + w[b]
    VW.append((a, b, 255 if t <= 0 else round(255 * w[a] / t)) if t > 0 else (0, 0, 255))
# textures -> atlas
mats = [m.name if m else '' for m in me.materials]
AW, AH = 1536, 1024
atlas = Image.new('RGBA', (AW, AH), (0, 0, 0, 255))
small = [(1024, 512, 256, 256), (1280, 512, 256, 256), (1024, 768, 256, 256), (1280, 768, 256, 256)]
rect = {}
for i, mn in enumerate(mats):
    base = mn.split('.')[0]
    f = os.path.join(src, 'Textures', base + '_color.tga')
    if not os.path.exists(f):
        c = [x for x in os.listdir(os.path.join(src, 'Textures')) if x.lower().startswith(base.lower()) and 'color' in x]
        f = os.path.join(src, 'Textures', c[0]) if c else None
    if 'body' in base: r = (0, 0, 1024, 1024)
    elif 'head' in base: r = (1024, 0, 512, 512)
    else: r = small.pop(0)
    rect[i] = r
    if f:
        im = Image.open(f); alpha = im.mode == 'RGBA' and 'opacity' in base
        im = im.convert('RGBA').resize((r[2], r[3]), Image.LANCZOS)
        if not alpha: im.putalpha(255)
        atlas.paste(im, (r[0], r[1]))
    print('mat', i, mn, f and os.path.basename(f), r)
uvl = me.uv_layers.active.data; cn = me.corner_normals
verts = {}; P = []; NR = []; UV = []; BN = []; IDX = []
for lt in me.loop_triangles:
    r = rect[lt.material_index]
    for li, vi in zip(lt.loops, lt.vertices):
        u, v = uvl[li].uv; u -= math.floor(u) if (u < 0 or u > 1) else 0; v -= math.floor(v) if (v < 0 or v > 1) else 0
        uu = (r[0] + u * r[2]) / AW; vv = 1 - (r[1] + (1 - v) * r[3]) / AH
        n = (N3 @ cn[li].vector).normalized()
        key = (vi, round(uu * 4096), round(vv * 4096), round(n.x * 20), round(n.y * 20), round(n.z * 20))
        k = verts.get(key)
        if k is None:
            k = verts[key] = len(P); P.append(conv(MW @ me.vertices[vi].co)); NR.append(conv(n)); UV.append((uu, vv)); BN.append(VW[vi])
        IDX.append(k)
P = np.array(P, 'f4'); y0 = float(P[:, 1].min()); P[:, 1] -= y0
J = {}
AWM = arm.matrix_world
def jp(n):
    b = arm.data.bones.get('Bip01 ' + n); c = conv(AWM @ b.head_local); return [round(c[0], 4), round(c[1] - y0, 4), round(c[2], 4)]
for k, n in (('hip', 'L Thigh'), ('knee', 'L Calf'), ('ankle', 'L Foot'), ('sh', 'L UpperArm'), ('el', 'L Forearm'), ('wr', 'L Hand'), ('neck', 'Head')): J[k] = jp(n)
n = len(P); assert n < 65536, n
nr = np.zeros((n, 4), 'i1'); nr[:, :3] = np.clip(np.round(np.array(NR) * 127), -127, 127)
uv = np.clip(np.round(np.array(UV) * 65535), 0, 65535).astype('u2')
bn = np.zeros((n, 4), 'u1'); bn[:, :3] = np.array(BN)
idx = np.array(IDX, 'u2')
with open(os.path.join(out, name + '.bin'), 'wb') as f:
    f.write(np.array([n, len(idx)], 'u4').tobytes()); f.write(P.tobytes()); f.write(nr.tobytes()); f.write(uv.tobytes()); f.write(bn.tobytes()); f.write(idx.tobytes())
atlas.save(os.path.join(out, name + '.webp'), quality=80, method=6)
json.dump({'id': name, 'h': round(float(P[:, 1].max()), 3), 'J': J, 'v': n, 't': len(idx) // 3}, open(os.path.join(out, name + '.json'), 'w'))
print('DONE', name, n, len(idx) // 3, J)
