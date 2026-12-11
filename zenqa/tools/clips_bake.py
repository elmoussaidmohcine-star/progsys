# Bake Rocketbox motion-capture clips into per-frame joint rotations for the ZENQA crowd skeleton.
# Each frame: pelvis position (3, drift removed, in units of hip height) + 13 quaternions (x,y,z,w), game axes:
# chest, head, upper arm L/R, forearm L/R, thigh L/R, calf L/R, foot L/R, pelvis — all relative to the T-pose.
import bpy, sys, json, base64, struct, math
from mathutils import Quaternion
R = sys.argv[-2]; OUT = sys.argv[-1]
BONES = ['Spine1', 'Head', 'L UpperArm', 'R UpperArm', 'L Forearm', 'R Forearm', 'L Thigh', 'R Thigh', 'L Calf', 'R Calf', 'L Foot', 'R Foot', 'Pelvis']
def load(f):
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=f)
    return [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
a = load(R + 'Avatars/Adults/Male_Adult_04/Export/Male_Adult_04.fbx')
REST = {n: (a.matrix_world @ a.data.bones['Bip01 ' + n].matrix_local).to_quaternion() for n in BONES}
HIP = (a.matrix_world @ a.data.bones['Bip01 Pelvis'].head_local).z
CLIPS = [('walk', 'xy/m_walk_neutral', 1), ('cool', 'xy/m_walk_cool_01', 1), ('jog', 'xy/m_run_neutral', 1), ('run', 'xy/m_run_fast_01', 1), ('idle', 'static/m_idle_neutral_01', 2),
         ('fwalk', 'xy/f_walk_neutral', 1), ('fjog', 'xy/f_run_neutral', 1), ('fidle', 'static/f_idle_neutral_01', 2),
         ('idle_talk', 'static/m_gestic_talk_neutral_01', 2), ('idle_listen', 'static/m_gestic_listen_neutral_01', 2), ('fidle_talk', 'static/f_gestic_talk_neutral_01', 2), ('fidle_listen', 'static/f_gestic_listen_neutral_01', 2),
         ('idle_look', 'static/m_idle_look_around_01', 2), ('idle_wait', 'static/m_idle_waiting_01', 2), ('idle_phone', 'static/m_cell_phone_talk_01', 2), ('fidle_look', 'static/f_idle_look_around_01', 2), ('fidle_wait', 'static/f_idle_waiting_01', 2)]
out = {}
for name, f, step in CLIPS:
    b = load(R + 'Animations/all_animations_max_motextr_' + f + '.max.fbx'); sc = bpy.context.scene
    act = b.animation_data.action; f0, f1 = [int(x) for x in act.frame_range]
    def pel(fr): sc.frame_set(fr); return (b.matrix_world @ b.pose.bones['Bip01 Pelvis'].matrix).translation.copy()
    p0 = pel(f0); p1 = pel(f1); drift = p1 - p0; dur = (f1 - f0) / sc.render.fps; cyc = 'idle' not in name
    data = []; n = 0; chk = 0
    for fr in range(f0, f1 if cyc else f1 + 1, step):
        sc.frame_set(fr); t = (fr - f0) / (f1 - f0)
        p = (b.matrix_world @ b.pose.bones['Bip01 Pelvis'].matrix).translation - drift * t - p0
        data += [p.x / HIP, (p.z + p0.z) / HIP, -p.y / HIP]
        for bn in BONES:
            q = (b.matrix_world @ b.pose.bones['Bip01 ' + bn].matrix).to_quaternion() @ REST[bn].inverted()
            data += [q.x, q.z, -q.y, q.w]
            if bn == 'L Thigh': chk = max(chk, math.degrees(q.angle))
        n += 1
    sp = math.hypot(drift.x, drift.y) / dur
    # phase alignment: fraction of the cycle where the left foot passes the right one going forward
    off = 0.0
    if cyc:
        def sd(fr): sc.frame_set(fr); return (b.matrix_world @ b.pose.bones['Bip01 L Foot'].matrix).translation.y - (b.matrix_world @ b.pose.bones['Bip01 R Foot'].matrix).translation.y
        vals = [sd(fr) for fr in range(f0, f1)]
        for k in range(len(vals)):
            v0, v1 = vals[k], vals[(k + 1) % len(vals)]
            if v0 > 0 >= v1: off = (k + v0 / (v0 - v1)) / len(vals); break
    out[name] = {'n': n, 'fps': sc.render.fps / step, 'speed': round(sp, 3), 'off': round(off, 4), 'dur': round(dur, 4), 'd': base64.b64encode(struct.pack('<%df' % len(data), *data)).decode()}
    sc.frame_set(f0); qa = (b.matrix_world @ b.pose.bones['Bip01 L UpperArm'].matrix).to_quaternion() @ REST['L UpperArm'].inverted()
    print(name, 'off', round(off, 3), 'frames', n, 'dur', round(dur, 2), 'speed', round(sp, 2), 'max thigh deg', round(chk), 'arm deg at f0', round(math.degrees(qa.angle)), 'axis', [round(x, 2) for x in qa.axis], 'pelvis h', round(p0.z / HIP, 3))
open(OUT, 'w').write('// ZENQA — motion-capture clips from the Microsoft Rocketbox library (MIT), baked by tools/clips_bake.py.\nwindow.G_CLIPS = ' + json.dumps(out) + ';\n')
